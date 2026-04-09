import NextAuth from 'next-auth'
import Credentials from 'next-auth/providers/credentials'
import Google from 'next-auth/providers/google'
import type { Provider } from 'next-auth/providers'
import bcrypt from 'bcryptjs'
import { prisma } from '@/lib/prisma'
import { normalizeEmailAddress } from '@/lib/utils'
import { z } from 'zod'

const authSecret = process.env.AUTH_SECRET ?? process.env.NEXTAUTH_SECRET

const loginSchema = z.object({
  email:    z.string().email(),
  password: z.string().min(6),
})

async function syncGoogleUser(params: {
  email: string
  name?: string | null
  image?: string | null
}) {
  const normalizedEmail = normalizeEmailAddress(params.email)

  const existingUser = await prisma.user.findFirst({
    where: {
      email: {
        equals: normalizedEmail,
        mode: 'insensitive',
      },
    },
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
      select: {
        id: true,
        email: true,
        name: true,
        image: true,
        role: true,
        createdAt: true,
      },
    })

    return { user: updatedUser, isNewUser: false }
  }

  const createdUser = await prisma.user.create({
    data: {
      email: normalizedEmail,
      name: params.name ?? normalizedEmail.split('@')[0],
      image: params.image ?? null,
      role: 'CUSTOMER',
      emailVerified: new Date(),
      lastLoginAt: new Date(),
      lastActiveAt: new Date(),
    },
    select: {
      id: true,
      email: true,
      name: true,
      image: true,
      role: true,
      createdAt: true,
    },
  })

  return { user: createdUser, isNewUser: true }
}

function scheduleAuthSideEffects(params: {
  userId: string
  email: string
  name?: string | null
  provider: 'credentials' | 'google'
  isNewUser?: boolean
  role?: string
  createdAt?: Date
}) {
  void (async () => {
    try {
      const { createNotificationForUser, sendPushNotificationToUser, sendNotificationToAdmins } = await import('@/lib/notifications')
      const { sendMarketingEmail } = await import('@/lib/marketing-email')

      if (params.provider === 'credentials') {
        await Promise.allSettled([
          sendMarketingEmail({ type: 'login', email: params.email, name: params.name }),
          createNotificationForUser(params.userId, {
            type: 'ACCOUNT',
            title: 'Connexion réussie',
            body: 'Votre espace Le Cadran est prêt. Retrouvez vos commandes, favoris et nouveautés.',
            url: '/shop/profile',
          }),
          sendPushNotificationToUser(
            params.userId,
            'Connexion réussie',
            'Votre espace Le Cadran est prêt. Retrouvez vos commandes, favoris et nouveautés.',
            undefined,
            {
              type: 'ACCOUNT',
              url: '/shop/profile',
            }
          ),
        ])
        return
      }

      if (params.isNewUser) {
        const { notifyN8n } = await import('@/lib/n8n')

        await Promise.allSettled([
          notifyN8n('nouvel-utilisateur', {
            id: params.userId,
            email: params.email,
            name: params.name || '',
            phone: '',
            role: params.role || 'CUSTOMER',
            source: 'google-oauth',
            authProvider: 'google',
            createdAt: params.createdAt?.toISOString() ?? new Date().toISOString(),
          }),
          sendMarketingEmail({ type: 'welcome', email: params.email, name: params.name }),
          createNotificationForUser(params.userId, {
            type: 'ACCOUNT',
            title: 'Bienvenue chez Le Cadran',
            body: 'Votre compte Google est prêt. Retrouvez vos favoris, commandes et nouveautés en un clic.',
            url: '/shop/profile',
          }),
          sendPushNotificationToUser(
            params.userId,
            'Bienvenue chez Le Cadran',
            'Votre compte Google est prêt. Retrouvez vos favoris, commandes et nouveautés en un clic.',
            undefined,
            {
              type: 'ACCOUNT',
              url: '/shop/profile',
            }
          ),
          sendNotificationToAdmins(
            'Nouveau compte Google créé',
            `${params.name || params.email} vient de créer un compte via Google.`,
            { email: params.email },
            {
              type: 'ACCOUNT',
              url: '/admin/customers',
            }
          ),
        ])
        return
      }

      await Promise.allSettled([
        sendMarketingEmail({ type: 'login', email: params.email, name: params.name }),
        createNotificationForUser(params.userId, {
          type: 'ACCOUNT',
          title: 'Connexion Google réussie',
          body: 'Votre espace Le Cadran est prêt. Retrouvez vos commandes, favoris et nouveautés.',
          url: '/shop/profile',
        }),
        sendPushNotificationToUser(
          params.userId,
          'Connexion Google réussie',
          'Votre espace Le Cadran est prêt. Retrouvez vos commandes, favoris et nouveautés.',
          undefined,
          {
            type: 'ACCOUNT',
            url: '/shop/profile',
          }
        ),
      ])
    } catch (error) {
      console.error('[AUTH_SIDE_EFFECTS]', error)
    }
  })()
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

      const normalizedEmail = normalizeEmailAddress(parsed.data.email)

      const user = await prisma.user.findFirst({
        where: {
          email: {
            equals: normalizedEmail,
            mode: 'insensitive',
          },
        },
      })
      if (!user || !user.password) return null

      const isValid = await bcrypt.compare(parsed.data.password, user.password)
      if (!isValid) return null

      const loggedInUser = await prisma.user.update({
        where: { id: user.id },
        data: {
          lastLoginAt: new Date(),
          lastActiveAt: new Date(),
        },
      })

      scheduleAuthSideEffects({
        userId: loggedInUser.id,
        email: loggedInUser.email,
        name: loggedInUser.name,
        provider: 'credentials',
      })

      return {
        id:    loggedInUser.id,
        email: loggedInUser.email,
        name:  loggedInUser.name,
        role:  loggedInUser.role,
        image: loggedInUser.image,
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
  trustHost: true,
  secret: authSecret,
  session: { strategy: 'jwt' },
  pages: {
    signIn:  '/auth/login',
    signOut: '/auth/login',
    error:   '/auth/login',
  },
  providers,
  callbacks: {
    async redirect({ url, baseUrl }) {
      if (url.startsWith('/')) {
        return `${baseUrl}${url}`
      }

      try {
        const target = new URL(url)
        if (target.origin === baseUrl) {
          return url
        }
      } catch {}

      return baseUrl
    },
    async signIn({ user, account, profile }) {
      if (account?.provider !== 'google') return true

      const email = user.email ? normalizeEmailAddress(user.email) : ''
      if (!email) return false

      const isEmailVerified =
        typeof profile === 'object' && profile && 'email_verified' in profile
          ? Boolean((profile as { email_verified?: boolean }).email_verified)
          : true

      if (!isEmailVerified) return false

      const syncedUser = await syncGoogleUser({
        email,
        name: user.name,
        image: user.image,
      })

      ;(user as typeof user & { id?: string; role?: string }).id = syncedUser.user.id
      ;(user as typeof user & { id?: string; role?: string }).role = syncedUser.user.role
      user.email = syncedUser.user.email
      user.name = syncedUser.user.name
      user.image = syncedUser.user.image

      scheduleAuthSideEffects({
        userId: syncedUser.user.id,
        email: syncedUser.user.email,
        name: syncedUser.user.name,
        provider: 'google',
        isNewUser: syncedUser.isNewUser,
        role: syncedUser.user.role,
        createdAt: syncedUser.user.createdAt,
      })

      return true
    },
    async jwt({ token, user }) {
      if (user) {
        token.id = (user as typeof user & { id?: string }).id
        token.role = (user as typeof user & { role?: string }).role
        token.picture = user.image ?? token.picture
        token.name = user.name ?? token.name
      }

      if (token.email && !token.id) {
        const dbUser = await prisma.user.findFirst({
          where: {
            email: {
              equals: normalizeEmailAddress(token.email),
              mode: 'insensitive',
            },
          },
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
