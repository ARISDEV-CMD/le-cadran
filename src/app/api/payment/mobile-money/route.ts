import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { initiatePayment, checkAndUpdatePayment } from '@/lib/mobile-money'
import { parseStoredPhone, validatePhoneForCountry } from '@/lib/phone'

// POST /api/payment/mobile-money  - Initier un paiement
export async function POST(req: NextRequest) {
  const session = await auth()
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Non authentifié' }, { status: 401 })
  }

  const { orderId, provider, phone } = await req.json()

  if (!orderId || !provider || !phone) {
    return NextResponse.json({ error: 'orderId, provider et phone requis' }, { status: 400 })
  }

  const parsed = parseStoredPhone(phone)
  const validation = validatePhoneForCountry(parsed.country, parsed.nationalDigits)

  if (!validation.isValid) {
    return NextResponse.json({ error: validation.message }, { status: 400 })
  }

  // Vérifier que la commande appartient à l'utilisateur
  const order = await prisma.order.findFirst({
    where: { id: orderId, userId: session.user.id, paymentStatus: 'PENDING' },
  })
  if (!order) {
    return NextResponse.json({ error: 'Commande introuvable ou déjà payée' }, { status: 404 })
  }

  const user = await prisma.user.findUnique({ where: { id: session.user.id } })

  const result = await initiatePayment({
    provider,
    phone: validation.value,
    amount: order.total,
    orderId: order.id,
    customerName: user?.name ?? 'Client',
  })

  if (result.success) {
    // Mettre à jour la commande avec la référence
    await prisma.order.update({
      where: { id: order.id },
      data: {
        mobileMoneyRef: result.reference,
        mobileMoneyPhone: validation.value,
        paymentMethod: provider === 'ORANGE_CM' ? 'ORANGE_MONEY' : 'MTN_MONEY',
      },
    })
  }

  return NextResponse.json(result)
}

// GET /api/payment/mobile-money?reference=XXX - Vérifier le statut
export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url)
  const reference = searchParams.get('reference')

  if (!reference) {
    return NextResponse.json({ error: 'reference requis' }, { status: 400 })
  }

  const isPaid = await checkAndUpdatePayment(reference)
  return NextResponse.json({ paid: isPaid })
}
