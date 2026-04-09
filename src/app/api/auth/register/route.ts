import { NextRequest, NextResponse, unstable_after } from 'next/server'
import bcrypt from 'bcryptjs'
import { prisma } from '@/lib/prisma'
import { parseStoredPhone, validatePhoneForCountry } from '@/lib/phone'
import { notifyN8n } from '@/lib/n8n'
import { normalizeEmailAddress } from '@/lib/utils'

export async function POST(req: NextRequest) {
  const { name, email, password, phone } = await req.json()
  const normalizedName = typeof name === 'string' ? name.trim() : ''
  const normalizedEmail = typeof email === 'string' ? normalizeEmailAddress(email) : ''
  if (!normalizedEmail || !password) return NextResponse.json({ error: 'Email et mot de passe requis' }, { status: 400 })
  if (password.length < 8) return NextResponse.json({ error: 'Mot de passe trop court (min. 8 caractères)' }, { status: 400 })
  let normalizedPhone: string | null = null

  if (typeof phone === 'string' && phone.trim()) {
    const parsed = parseStoredPhone(phone)
    const validation = validatePhoneForCountry(parsed.country, parsed.nationalDigits)

    if (!validation.isValid) {
      return NextResponse.json({ error: validation.message }, { status: 400 })
    }

    normalizedPhone = validation.value
  }
  const existing = await prisma.user.findFirst({
    where: {
      email: {
        equals: normalizedEmail,
        mode: 'insensitive',
      },
    },
  })
  if (existing) return NextResponse.json({ error: 'Cet email est déjà utilisé' }, { status: 409 })
  const hashedPassword = await bcrypt.hash(password, 12)
  const user = await prisma.user.create({ 
    data: { 
      name: normalizedName || null,
      email: normalizedEmail,
      password: hashedPassword, 
      phone: normalizedPhone,
      role: 'CUSTOMER',
      lastLoginAt: new Date(),
      lastActiveAt: new Date(),
    } 
  })

  unstable_after(async () => {
    try {
      const { sendMarketingEmail } = await import('@/lib/marketing-email')

      await Promise.allSettled([
        notifyN8n('nouvel-utilisateur', {
          id: user.id,
          email: user.email,
          name: user.name || '',
          phone: user.phone || '',
          role: user.role,
          source: 'platform-register',
          authProvider: 'credentials',
          createdAt: user.createdAt?.toISOString?.() ?? new Date().toISOString(),
        }),
        sendMarketingEmail({
          type: 'welcome',
          email: user.email,
          name: user.name,
        }),
      ])
    } catch (error) {
      console.error('[REGISTER_ASYNC_SIDE_EFFECTS]', error)
    }
  })

  try {
    const { createNotificationForUser, sendNotificationToAdmins } = await import('@/lib/notifications')

    await Promise.allSettled([
      createNotificationForUser(user.id, {
        type: 'ACCOUNT',
        title: 'Bienvenue chez Le Cadran',
        body: 'Votre compte est créé. Activez vos notifications et découvrez vos sélections en cours.',
        url: '/shop/profile',
      }),
      sendNotificationToAdmins(
        'Nouveau compte créé',
        `${user.name || user.email} vient de créer un compte client.`,
        { email: user.email },
        {
          type: 'ACCOUNT',
          url: '/admin/customers',
        }
      ),
    ])
  } catch (error) {
    console.error('[REGISTER_NOTIFY]', error)
  }

  return NextResponse.json({ id: user.id, email: user.email }, { status: 201 })
}
