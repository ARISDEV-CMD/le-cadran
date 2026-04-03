import 'server-only'

import { Resend } from 'resend'
import { CONTACT } from '@/lib/contact'

type EmailJourney = 'welcome' | 'login'

type MarketingEmailPayload = {
  type: EmailJourney
  email: string
  name?: string | null
}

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
  return `Le Cadran <${from}>`
}

function getReplyTo() {
  return process.env.EMAIL_REPLY_TO || CONTACT.email
}

function getFirstName(name?: string | null, email?: string) {
  const base = name?.trim() || email?.split('@')[0] || 'cher client'
  return base.split(/\s+/)[0]
}

function getJourneyContent(type: EmailJourney, firstName: string, siteUrl: string) {
  const catalogueUrl = `${siteUrl}/shop/products`
  const profileUrl = `${siteUrl}/shop/profile`
  const timestamp = new Date().toLocaleString('fr-FR', {
    dateStyle: 'medium',
    timeStyle: 'short',
  })

  if (type === 'welcome') {
    return {
      subject: `${firstName}, bienvenue dans l'univers Le Cadran`,
      preview: 'Votre compte est prêt. Découvrez nos montres, bijoux et sélections exclusives.',
      title: `Bienvenue ${firstName},`,
      intro:
        "Votre compte Le Cadran est maintenant actif. Vous accédez à une sélection pensée pour celles et ceux qui veulent offrir ou porter des pièces qui marquent.",
      highlight:
        'Montres, bijoux et accessoires soigneusement présentés, filtres avancés, favoris, panier et suivi de commandes: tout est prêt pour une expérience fluide.',
      primaryLabel: 'Découvrir la collection',
      primaryHref: catalogueUrl,
      secondaryLabel: 'Compléter mon profil',
      secondaryHref: profileUrl,
      closing:
        "Surveillez votre boîte mail: nous y partagerons aussi nos arrivages, coups de coeur et idées cadeaux.",
    }
  }

  return {
    subject: `Connexion détectée sur votre compte Le Cadran`,
    preview: 'Votre connexion a bien été enregistrée. Vérifiez l’activité récente de votre compte.',
    title: `Connexion confirmée, ${firstName}.`,
    intro:
      `Une connexion à votre compte Le Cadran vient d’être confirmée le ${timestamp}.`,
    highlight:
      "Si c’était bien vous, aucune action n’est requise. Vous pouvez reprendre votre navigation, consulter votre profil ou retrouver votre panier en cours.",
    primaryLabel: 'Accéder à mon espace',
    primaryHref: profileUrl,
    secondaryLabel: 'Voir la collection',
    secondaryHref: catalogueUrl,
    closing:
      "Si cette connexion ne vient pas de vous, changez votre mot de passe dès maintenant et contactez notre équipe sans attendre.",
  }
}

function renderEmailHtml(payload: ReturnType<typeof getJourneyContent>) {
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
      <title>${payload.title}</title>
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
                  <h1 style="margin:0;font-size:26px;color:#ffffff;font-family:'Playfair Display', Georgia, serif;font-weight:700;line-height:1.2;">${payload.title}</h1>
                </td>
              </tr>
              
              <!-- Content -->
              <tr>
                <td style="padding: 40px;">
                  <p style="margin:0 0 24px;font-size:16px;line-height:1.6;color:${midnight};">
                    ${payload.intro}
                  </p>
                  
                  <div style="padding:24px;background-color:${offWhite};border:1px solid ${border};border-radius:4px;margin-bottom:30px;">
                    <div style="font-size:15px;line-height:1.7;color:${midnight};">
                      ${payload.highlight}
                    </div>
                  </div>

                  <div style="text-align:center;margin-top:32px;">
                    <a href="${payload.primaryHref}" style="display:inline-block;padding:16px 32px;background-color:${midnight};color:#ffffff;text-decoration:none;font-size:13px;letter-spacing:0.15em;text-transform:uppercase;font-weight:700;border-radius:4px;">
                      ${payload.primaryLabel}
                    </a>
                    <a href="${payload.secondaryHref}" style="display:inline-block;margin-left:10px;padding:15px 30px;border:1px solid ${border};color:${midnight};text-decoration:none;font-size:13px;letter-spacing:0.15em;text-transform:uppercase;font-weight:600;border-radius:4px;">
                      ${payload.secondaryLabel}
                    </a>
                  </div>

                  <p style="margin:32px 0 0;font-size:14px;line-height:1.6;color:#64748b;">
                    ${payload.closing}
                  </p>
                </td>
              </tr>

              <!-- Footer -->
              <tr>
                <td style="padding:30px 40px;background-color:#fcfcfb;border-top:1px solid ${border};">
                  <p style="margin:0 0 12px;font-size:11px;letter-spacing:0.15em;text-transform:uppercase;color:${gold};font-weight:bold;">Besoin d'aide ?</p>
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

function renderEmailText(payload: ReturnType<typeof getJourneyContent>) {
  return [
    `Le Cadran`,
    '',
    payload.title,
    payload.intro,
    '',
    payload.highlight,
    '',
    `${payload.primaryLabel}: ${payload.primaryHref}`,
    `${payload.secondaryLabel}: ${payload.secondaryHref}`,
    '',
    payload.closing,
    '',
    `WhatsApp: ${CONTACT.whatsappDisplay}`,
    `Email: ${CONTACT.email}`,
  ].join('\n')
}

export async function sendMarketingEmail({ type, email, name }: MarketingEmailPayload) {
  if (!resend) return { sent: false as const, reason: 'missing_api_key' as const }

  const firstName = getFirstName(name, email)
  const siteUrl = getSiteUrl()
  const content = getJourneyContent(type, firstName, siteUrl)

  try {
    const { error } = await resend.emails.send({
      from: getEmailFrom(),
      reply_to: getReplyTo(),
      to: email,
      subject: content.subject,
      html: renderEmailHtml(content),
      text: renderEmailText(content),
    })

    if (error) {
      console.error(`[email:${type}]`, error)
      return { sent: false as const, reason: 'provider_error' as const }
    }

    return { sent: true as const }
  } catch (error) {
    console.error(`[email:${type}]`, error)
    return { sent: false as const, reason: 'unexpected_error' as const }
  }
}
