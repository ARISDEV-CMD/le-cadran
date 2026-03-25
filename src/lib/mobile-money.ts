/**
 * Service de paiement Mobile Money Cameroun
 * Supporte Orange Money CM et MTN Mobile Money CM
 */

import { MobileMoneyPaymentRequest, MobileMoneyPaymentResponse, MobileMoneyProvider } from '@/types'
import { prisma } from '@/lib/prisma'
import { generateReference } from '@/lib/utils'

// ─── Orange Money CM ──────────────────────────────────────────────────────────

class OrangeMoneyService {
  private baseUrl: string
  private clientId: string
  private clientSecret: string
  private accessToken: string | null = null
  private tokenExpiry: Date | null = null

  constructor() {
    this.baseUrl     = process.env.ORANGE_MONEY_BASE_URL!
    this.clientId    = process.env.ORANGE_MONEY_CLIENT_ID!
    this.clientSecret = process.env.ORANGE_MONEY_CLIENT_SECRET!
  }

  private async getAccessToken(): Promise<string> {
    if (this.accessToken && this.tokenExpiry && new Date() < this.tokenExpiry) {
      return this.accessToken
    }

    const credentials = Buffer.from(`${this.clientId}:${this.clientSecret}`).toString('base64')

    const res = await fetch('https://api.orange.com/oauth/v3/token', {
      method: 'POST',
      headers: {
        'Authorization': `Basic ${credentials}`,
        'Content-Type': 'application/x-www-form-urlencoded',
        'Accept': 'application/json',
      },
      body: 'grant_type=client_credentials',
    })

    if (!res.ok) throw new Error('Impossible d\'obtenir le token Orange Money')

    const data = await res.json()
    this.accessToken = data.access_token
    this.tokenExpiry = new Date(Date.now() + (data.expires_in - 60) * 1000)

    return this.accessToken!
  }

  async initiatePayment(req: MobileMoneyPaymentRequest): Promise<MobileMoneyPaymentResponse> {
    const token = await this.getAccessToken()
    const reference = generateReference('OM')

    const payload = {
      merchant_key:   this.clientId,
      currency:       'XAF',
      order_id:       reference,
      amount:         Math.round(req.amount),
      return_url:     `${process.env.NEXT_PUBLIC_APP_URL}/shop/orders/${req.orderId}?payment=success`,
      cancel_url:     `${process.env.NEXT_PUBLIC_APP_URL}/shop/checkout?payment=cancelled`,
      notif_url:      `${process.env.NEXT_PUBLIC_APP_URL}/api/payment/webhook/orange`,
      lang:           'fr',
      reference:      reference,
    }

    const res = await fetch(`${this.baseUrl}/webpayment`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
        'Accept': 'application/json',
      },
      body: JSON.stringify(payload),
    })

    const data = await res.json()

    if (!res.ok || data.status !== '200') {
      return {
        success:   false,
        reference,
        message:   data.message || 'Erreur paiement Orange Money',
      }
    }

    return {
      success:     true,
      reference,
      providerRef: data.pay_token,
      message:     'Redirection vers Orange Money',
      redirectUrl: data.payment_url,
    }
  }

  async checkPaymentStatus(reference: string): Promise<PaymentStatus> {
    const token = await this.getAccessToken()

    const res = await fetch(`${this.baseUrl}/webpayment/${reference}`, {
      headers: { 'Authorization': `Bearer ${token}` },
    })

    const data = await res.json()

    if (data.status === 'SUCCESSFULL') return 'PAID'
    if (data.status === 'FAILED')      return 'FAILED'
    return 'PENDING'
  }
}

type PaymentStatus = 'PENDING' | 'PAID' | 'FAILED'

// ─── MTN Mobile Money CM ──────────────────────────────────────────────────────

class MTNMomoService {
  private baseUrl:          string
  private apiKey:           string
  private userId:           string
  private subscriptionKey:  string

  constructor() {
    this.baseUrl         = process.env.MTN_MOMO_BASE_URL!
    this.apiKey          = process.env.MTN_MOMO_API_KEY!
    this.userId          = process.env.MTN_MOMO_USER_ID!
    this.subscriptionKey = process.env.MTN_MOMO_SUBSCRIPTION_KEY!
  }

  private async getAccessToken(): Promise<string> {
    const credentials = Buffer.from(`${this.userId}:${this.apiKey}`).toString('base64')

    const res = await fetch(`${this.baseUrl}/collection/token/`, {
      method: 'POST',
      headers: {
        'Authorization':  `Basic ${credentials}`,
        'Ocp-Apim-Subscription-Key': this.subscriptionKey,
      },
    })

    if (!res.ok) throw new Error('Impossible d\'obtenir le token MTN MoMo')
    const data = await res.json()
    return data.access_token
  }

  async requestToPay(req: MobileMoneyPaymentRequest): Promise<MobileMoneyPaymentResponse> {
    const token     = await this.getAccessToken()
    const reference = generateReference('MTN')

    // Formatage numéro Cameroun (6XXXXXXXX → 237 6XXXXXXXX)
    const phone = req.phone.startsWith('237')
      ? req.phone
      : `237${req.phone.replace(/^0/, '')}`

    const payload = {
      amount:        String(Math.round(req.amount)),
      currency:      'XAF',
      externalId:    reference,
      payer: {
        partyIdType: 'MSISDN',
        partyId:     phone,
      },
      payerMessage:  `Commande Le Cadran #${req.orderId.slice(-8).toUpperCase()}`,
      payeeNote:     `Paiement ${req.customerName}`,
    }

    const res = await fetch(`${this.baseUrl}/collection/v1_0/requesttopay`, {
      method: 'POST',
      headers: {
        'Authorization':              `Bearer ${token}`,
        'X-Reference-Id':             reference,
        'X-Target-Environment':       process.env.NODE_ENV === 'production' ? 'mtnCameroon' : 'sandbox',
        'Ocp-Apim-Subscription-Key':  this.subscriptionKey,
        'Content-Type':               'application/json',
      },
      body: JSON.stringify(payload),
    })

    if (res.status === 202) {
      return {
        success:   true,
        reference,
        message:   'Demande de paiement envoyée. Confirmez sur votre téléphone MTN.',
      }
    }

    const error = await res.text()
    return {
      success:  false,
      reference,
      message:  `Erreur MTN MoMo: ${error}`,
    }
  }

  async checkPaymentStatus(reference: string): Promise<PaymentStatus> {
    const token = await this.getAccessToken()

    const res = await fetch(`${this.baseUrl}/collection/v1_0/requesttopay/${reference}`, {
      headers: {
        'Authorization':             `Bearer ${token}`,
        'X-Target-Environment':      process.env.NODE_ENV === 'production' ? 'mtnCameroon' : 'sandbox',
        'Ocp-Apim-Subscription-Key': this.subscriptionKey,
      },
    })

    const data = await res.json()
    if (data.status === 'SUCCESSFUL') return 'PAID'
    if (data.status === 'FAILED')     return 'FAILED'
    return 'PENDING'
  }
}

// ─── Service unifié ───────────────────────────────────────────────────────────

const orangeMoney = new OrangeMoneyService()
const mtnMomo     = new MTNMomoService()

export async function initiatePayment(
  req: MobileMoneyPaymentRequest
): Promise<MobileMoneyPaymentResponse> {
  const reference = generateReference(req.provider === 'ORANGE_CM' ? 'OM' : 'MTN')

  try {
    let result: MobileMoneyPaymentResponse

    if (req.provider === 'ORANGE_CM') {
      result = await orangeMoney.initiatePayment(req)
    } else {
      result = await mtnMomo.requestToPay(req)
    }

    // Sauvegarder la transaction en BDD
    await prisma.mobileMoneyTransaction.create({
      data: {
        orderId:   req.orderId,
        provider:  req.provider,
        phone:     req.phone,
        amount:    req.amount,
        reference: result.reference,
        status:    result.success ? 'PENDING' : 'FAILED',
        providerRef: result.providerRef,
      },
    })

    return result
  } catch (error) {
    console.error('Erreur paiement mobile money:', error)
    return {
      success:   false,
      reference,
      message:   'Erreur technique. Veuillez réessayer ou choisir un autre moyen de paiement.',
    }
  }
}

export async function checkAndUpdatePayment(reference: string): Promise<boolean> {
  const transaction = await prisma.mobileMoneyTransaction.findUnique({
    where: { reference },
  })
  if (!transaction) return false

  let status: PaymentStatus
  if (transaction.provider === 'ORANGE_CM') {
    status = await orangeMoney.checkPaymentStatus(reference)
  } else {
    status = await mtnMomo.checkPaymentStatus(reference)
  }

  if (status === 'PAID') {
    await prisma.$transaction([
      prisma.mobileMoneyTransaction.update({
        where: { reference },
        data:  { status: 'PAID' },
      }),
      prisma.order.update({
        where: { id: transaction.orderId },
        data:  { paymentStatus: 'PAID', status: 'PROCESSING' },
      }),
    ])
    return true
  }

  if (status === 'FAILED') {
    await prisma.mobileMoneyTransaction.update({
      where: { reference },
      data:  { status: 'FAILED' },
    })
  }

  return false
}
