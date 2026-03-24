import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { parseStoredPhone, validatePhoneForCountry } from '@/lib/phone'

export async function GET() {
  const session = await auth()
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Non authentifié' }, { status: 401 })
  }

  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: { id: true, email: true, name: true, phone: true, role: true, createdAt: true },
  })

  return NextResponse.json({ user })
}

export async function PATCH(req: NextRequest) {
  const session = await auth()
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Non authentifié' }, { status: 401 })
  }

  const body = await req.json().catch(() => ({}))
  const name = typeof body.name === 'string' ? body.name.trim() : ''
  const phone = typeof body.phone === 'string' ? body.phone.trim() : ''
  let normalizedPhone: string | null = null

  if (phone) {
    const parsed = parseStoredPhone(phone)
    const validation = validatePhoneForCountry(parsed.country, parsed.nationalDigits)

    if (!validation.isValid) {
      return NextResponse.json({ error: validation.message }, { status: 400 })
    }

    normalizedPhone = validation.value
  }

  const updated = await prisma.user.update({
    where: { id: session.user.id },
    data: {
      name:  name || null,
      phone: normalizedPhone,
    },
    select: { id: true, email: true, name: true, phone: true, role: true, createdAt: true },
  })

  return NextResponse.json({ user: updated })
}
