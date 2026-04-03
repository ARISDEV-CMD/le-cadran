import 'server-only'

import { Resend } from 'resend'
import { CONTACT } from '@/lib/contact'
import { formatPrice } from '@/lib/utils'

const resend = process.env.RESEND_API_KEY ? new Resend(process.env.RESEND_API_KEY) : null

function getSiteUrl() {
  if (process.env.NEXT_PUBLIC_APP_URL) return process.env.NEXT_PUBLIC_APP_URL
  if (process.env.NEXTAUTH_URL) return process.env.NEXTAUTH_URL
  if (process.env.AUTH_URL) return process.env.AUTH_URL
  if (process.env.VERCEL_URL) return `https://${process.env.VERCEL_URL}`
  return 'http://localhost:3000'
}

function getEmailFrom() {
  return process.env.EMAIL_FROM || 'Le Cadran <onboarding@resend.dev>'
}

function getReplyTo() {
  return process.env.EMAIL_REPLY_TO || CONTACT.email
}

function renderHtml(title: string, intro: string, details: string, ctaLabel?: string, ctaHref?: string) {
  return `
  <div style="margin:0;padding:32px 16px;background:#050505;font-family:Arial,Helvetica,sans-serif;color:#f4efe3;">
    <div style="max-width:640px;margin:0 auto;background:#111111;border:1px solid rgba(201,168,76,0.25);">
      <div style="padding:28px 28px 18px;border-bottom:1px solid rgba(201,168,76,0.12);background:linear-gradient(135deg,#141414 0%,#0a0a0a 100%);">
        <div style="font-size:12px;letter-spacing:0.28em;text-transform:uppercase;color:#c9a84c;margin-bottom:14px;">Le Cadran</div>
        <h1 style="margin:0 0 12px;font-size:28px;line-height:1.2;color:#ffffff;font-family:Georgia,serif;">${title}</h1>
        <p style="margin:0;color:#c5c9cf;font-size:15px;line-height:1.7;">${intro}</p>
      </div>

      <div style="padding:28px;">
        <div style="padding:18px;border:1px solid rgba(201,168,76,0.18);background:rgba(201,168,76,0.06);color:#efe2b2;font-size:15px;line-height:1.7;">
          ${details}
        </div>

        ${ctaHref && ctaLabel ? `
        <div style="margin-top:26px;">
          <a href="${ctaHref}" style="display:inline-block;padding:14px 22px;background:#c9a84c;color:#111111;text-decoration:none;font-size:12px;letter-spacing:0.18em;text-transform:uppercase;font-weight:700;">
            ${ctaLabel}
          </a>
        </div>
        ` : ''}
      </div>

      <div style="padding:20px 28px;border-top:1px solid rgba(201,168,76,0.12);background:#0a0a0a;">
        <p style="margin:0 0 10px;font-size:12px;letter-spacing:0.2em;text-transform:uppercase;color:#c9a84c;">Besoin d'aide ?</p>
        <p style="margin:0;color:#a8b5c1;font-size:13px;line-height:1.7;">
          WhatsApp: ${CONTACT.whatsappDisplay}<br />
          Email: ${CONTACT.email}
        </p>
      </div>
    </div>
  </div>`
}

export async function sendOrderConfirmationEmail(userEmail: string, userName: string, order: any) {
  if (!resend) return { sent: false as const, reason: 'missing_api_key' as const }

  const siteUrl = getSiteUrl()
  const orderUrl = `${siteUrl}/shop/orders/${order.id}`
  const firstName = userName?.trim().split(/\s+/)[0] || 'cher client'

  const title = "Votre commande est confirmée"
  const intro = `Merci pour votre achat ${firstName}. Votre commande #${order.orderNumber} a bien été enregistrée.`
  const details = `
    <strong>Montant total:</strong> ${formatPrice(order.total)}<br/>
    <strong>Moyen de paiement:</strong> ${order.paymentMethod}<br/>
    <br/>
    Nos équipes préparent actuellement votre colis. Vous serez averti(e) dès qu'il sera en route.
  `

  try {
    const { error } = await resend.emails.send({
      from: getEmailFrom(),
      reply_to: getReplyTo(),
      to: userEmail,
      subject: `Confirmation de votre commande #${order.orderNumber}`,
      html: renderHtml(title, intro, details, 'Suivre ma commande', orderUrl),
    })

    if (error) {
      console.error('[email:order-confirmation]', error)
      return { sent: false as const, error }
    }
    return { sent: true as const }
  } catch (error) {
    console.error('[email:order-confirmation]', error)
    return { sent: false as const, error }
  }
}

export async function sendOrderAlertToAdminsEmail(order: any, user: any) {
  if (!resend) return { sent: false as const, reason: 'missing_api_key' as const }

  const siteUrl = getSiteUrl()
  const adminUrl = `${siteUrl}/admin/orders/${order.id}`
  const adminEmail = process.env.ADMIN_ALERT_EMAIL || getEmailFrom()

  const title = "Nouvelle Commande !"
  const intro = `Une nouvelle commande (#${order.orderNumber}) a été passée par ${user?.name || user?.email}.`
  const details = `
    <strong>Client:</strong> ${user?.name || 'N/A'} (${user?.email || 'N/A'})<br/>
    <strong>Montant total:</strong> ${formatPrice(order.total)}<br/>
    <strong>Méthode de paiement:</strong> ${order.paymentMethod}<br/>
  `

  try {
    const { error } = await resend.emails.send({
      from: getEmailFrom(),
      to: adminEmail, // Send to admin email explicitly mapped in env, or fallback to sender.
      subject: `🚨 Nouvelle commande #${order.orderNumber} (${formatPrice(order.total)})`,
      html: renderHtml(title, intro, details, 'Voir la commande (Admin)', adminUrl),
    })

    if (error) {
      console.error('[email:admin-alert]', error)
      return { sent: false as const, error }
    }
    return { sent: true as const }
  } catch (error) {
    console.error('[email:admin-alert]', error)
    return { sent: false as const, error }
  }
}
