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
  const from = process.env.EMAIL_FROM || 'onboarding@resend.dev'
  // Si c'est l'e-mail par défaut de Resend, on peut quand même changer le nom d'affichage
  return `Le Cadran <${from}>`
}

function getReplyTo() {
  return process.env.EMAIL_REPLY_TO || CONTACT.email
}

function renderHtml(title: string, intro: string, details: string, ctaLabel?: string, ctaHref?: string) {
  const gold = '#C9A84C'
  const midnight = '#0F1628'
  const offWhite = '#FAFAF8'
  const border = '#E8E2D5'

  return `
  <!DOCTYPE html>
  <html>
    <head>
      <meta charset="utf-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>${title}</title>
    </head>
    <body style="margin:0;padding:0;background-color:${offWhite};font-family:'Helvetica Neue', Helvetica, Arial, sans-serif;color:${midnight};">
      <table width="100%" border="0" cellspacing="0" cellpadding="0" style="background-color:${offWhite};">
        <tr>
          <td align="center" style="padding: 40px 16px;">
            <table width="100%" border="0" cellspacing="0" cellpadding="0" style="max-width:600px;background-color:#ffffff;border:1px solid ${border};border-radius:8px;overflow:hidden;box-shadow:0 4px 12px rgba(15, 22, 40, 0.04);">
              <!-- Header -->
              <tr>
                <td style="padding: 40px 40px 30px;background:linear-gradient(135deg, ${midnight} 0%, #1c2e5e 100%);text-align:center;">
                  <div style="font-size:12px;letter-spacing:0.3em;text-transform:uppercase;color:${gold};margin-bottom:16px;font-weight:bold;">Le Cadran</div>
                  <h1 style="margin:0;font-size:26px;color:#ffffff;font-family:'Playfair Display', Georgia, serif;font-weight:700;line-height:1.2;">${title}</h1>
                </td>
              </tr>
              
              <!-- Content -->
              <tr>
                <td style="padding: 40px;">
                  <p style="margin:0 0 24px;font-size:16px;line-height:1.6;color:${midnight};">
                    ${intro}
                  </p>
                  
                  <div style="padding:24px;background-color:${offWhite};border:1px solid ${border};border-radius:4px;margin-bottom:30px;">
                    <div style="font-size:15px;line-height:1.7;color:${midnight};">
                      ${details}
                    </div>
                  </div>

                  ${ctaHref && ctaLabel ? `
                  <div style="text-align:center;margin-top:32px;">
                    <a href="${ctaHref}" style="display:inline-block;padding:16px 32px;background-color:${midnight};color:#ffffff;text-decoration:none;font-size:13px;letter-spacing:0.15em;text-transform:uppercase;font-weight:700;border-radius:4px;">
                      ${ctaLabel}
                    </a>
                  </div>
                  ` : ''}
                </td>
              </tr>

              <!-- Footer -->
              <tr>
                <td style="padding:30px 40px;background-color:#fcfcfb;border-top:1px solid ${border};">
                  <p style="margin:0 0 12px;font-size:11px;letter-spacing:0.15em;text-transform:uppercase;color:${gold};font-weight:bold;">Service Client Premium</p>
                  <table width="100%" border="0" cellspacing="0" cellpadding="0">
                    <tr>
                      <td style="font-size:13px;line-height:1.6;color:#64748b;">
                        WhatsApp: <a href="https://wa.me/${CONTACT.whatsappDigits}" style="color:${midnight};text-decoration:none;font-weight:600;">${CONTACT.whatsappDisplay}</a><br />
                        Email: <a href="mailto:${CONTACT.email}" style="color:${midnight};text-decoration:none;font-weight:600;">${CONTACT.email}</a>
                      </td>
                    </tr>
                  </table>
                </td>
              </tr>
            </table>
            
            <p style="margin-top:24px;font-size:12px;color:#94a3b8;text-align:center;">
              &copy; ${new Date().getFullYear()} Le Cadran. Tous droits réservés.
            </p>
          </td>
        </tr>
      </table>
    </body>
  </html>`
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
