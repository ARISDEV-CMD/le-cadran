import NextAuth from 'next-auth'
import Credentials from 'next-auth/providers/credentials'
import Google from 'next-auth/providers/google'
import type { Provider } from 'next-auth/providers'
import bcrypt from 'bcryptjs'
import { prisma } from '@/lib/prisma'
import { z } from 'zod'
import { sendNotificationToUser } from '@/lib/notifications'

const loginSchema = z.object({
  email:    z.string().email(),
  password: z.string().min(6),
})

async function syncGoogleUser(params: {
  email: string
  name?: string | null
  image?: string | null
}) {
  const existingUser = await prisma.user.findUnique({
    where: { email: params.email },
  })

  if (existingUser) {
    const updatedUser = await prisma.user.update({
      where: { id: existingUser.id },
      data: {
        name: params.name || existingUser.name,
        image: params.image || existingUser.image,
        emailVerified: existingUser.emailVerified ?? new Date(),
        lastLoginAt: new Date(),
        lastActiveAt: new Date(),
      },
    })

    try {
      await sendNotificationToUser(
        updatedUser.id,
        'Connexion Google réussie',
        'Votre espace Le Cadran est prêt. Retrouvez vos commandes, favoris et nouveautés.',
        undefined,
        {
          type: 'ACCOUNT',
          url: '/shop/profile',
        }
      )
    } catch (error) {
      console.error('[AUTH_GOOGLE_LOGIN_NOTIFY]', error)
    }

    return { user: updatedUser, isNewUser: false }
  }

  const createdUser = await prisma.user.create({
    data: {
      email: params.email,
      name: params.name ?? params.email.split('@')[0],
      image: params.image ?? null,
      role: 'CUSTOMER',
      emailVerified: new Date(),
      lastLoginAt: new Date(),
      lastActiveAt: new Date(),
    },
  })

  try {
    const { createNotificationForUser, sendNotificationToAdmins } = await import('@/lib/notifications')

    await Promise.allSettled([
      createNotificationForUser(createdUser.id, {
        type: 'ACCOUNT',
        title: 'Bienvenue chez Le Cadran',
        body: 'Votre compte Google est prêt. Retrouvez vos favoris, commandes et nouveautés en un clic.',
        url: '/shop/profile',
      }),
      sendNotificationToAdmins(
        'Nouveau compte Google créé',
        `${createdUser.name || createdUser.email} vient de créer un compte via Google.`,
        { email: createdUser.email },
        {
          type: 'ACCOUNT',
          url: '/admin/customers',
        }
      ),
    ])
  } catch (error) {
    console.error('[AUTH_GOOGLE_REGISTER_NOTIFY]', error)
  }

  return { user: createdUser, isNewUser: true }
}

const providers: Provider[] = [
  Credentials({
    name: 'credentials',
    credentials: {
      email:    { label: 'Email',       type: 'email' },
      password: { label: 'Mot de passe', type: 'password' },
    },
    async authorize(credentials) {
      const parsed = loginSchema.safeParse(credentials)
      if (!parsed.success) return null

      const user = await prisma.user.findUnique({
        where: { email: parsed.data.email },
      })
      if (!user || !user.password) return null

      const isValid = await bcrypt.compare(parsed.data.password, user.password)
      if (!isValid) return null

      await prisma.user.update({
        where: { id: user.id },
        data: {
          lastLoginAt: new Date(),
          lastActiveAt: new Date(),
        },
      })

      try {
        await sendNotificationToUser(
          user.id,
          'Connexion réussie',
          'Votre espace Le Cadran est prêt. Retrouvez vos commandes, favoris et nouveautés.',
          undefined,
          {
            type: 'ACCOUNT',
            url: '/shop/profile',
          }
        )
      } catch (error) {
        console.error('[AUTH_LOGIN_NOTIFY]', error)
      }

      return {
        id:    user.id,
        email: user.email,
        name:  user.name,
        role:  user.role,
        image: user.image,
      }
    },
  }),
]

if (process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET) {
  providers.push(
    Google({
      clientId: process.env.GOOGLE_CLIENT_ID,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET,
    })
  )
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  session: { strategy: 'jwt' },
  pages: {
    signIn:  '/auth/login',
    signOut: '/auth/login',
    error:   '/auth/login',
  },
  providers,
  callbacks: {
    async signIn({ user, account, profile }) {
      if (account?.provider !== 'google') return true

      const email = user.email?.trim().toLowerCase()
      if (!email) return false

      const isEmailVerified =
        typeof profile === 'object' && profile && 'email_verified' in profile
          ? Boolean((profile as { email_verified?: boolean }).email_verified)
          : true

      if (!isEmailVerified) return false

      await syncGoogleUser({
        email,
        name: user.name,
        image: user.image,
      })

      return true
    },
    async jwt({ token, user, account }) {
      if (user) {
        token.id   = user.id
        token.role = (user as any).role
      }

      if (token.email && (!token.id || account?.provider === 'google')) {
        const dbUser = await prisma.user.findUnique({
          where: { email: token.email.toLowerCase() },
          select: { id: true, role: true, image: true, name: true },
        })

        if (dbUser) {
          token.id = dbUser.id
          token.role = dbUser.role
          token.picture = dbUser.image ?? token.picture
          token.name = dbUser.name ?? token.name
        }
      }

      return token
    },
    async session({ session, token }) {
      if (token && session.user) {
        session.user.id   = token.id as string
        session.user.role = token.role as string
      }
      return session
    },
  },
})
