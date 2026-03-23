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
  return process.env.EMAIL_FROM || 'Le Cadran <onboarding@resend.dev>'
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
  return `
  <div style="margin:0;padding:32px 16px;background:#050505;font-family:Arial,Helvetica,sans-serif;color:#f4efe3;">
    <div style="display:none;overflow:hidden;line-height:1px;opacity:0;max-height:0;max-width:0;">
      ${payload.preview}
    </div>
    <div style="max-width:640px;margin:0 auto;background:#111111;border:1px solid rgba(201,168,76,0.25);">
      <div style="padding:28px 28px 18px;border-bottom:1px solid rgba(201,168,76,0.12);background:linear-gradient(135deg,#141414 0%,#0a0a0a 100%);">
        <div style="font-size:12px;letter-spacing:0.28em;text-transform:uppercase;color:#c9a84c;margin-bottom:14px;">Le Cadran</div>
        <h1 style="margin:0 0 12px;font-size:28px;line-height:1.2;color:#ffffff;font-family:Georgia,serif;">${payload.title}</h1>
        <p style="margin:0;color:#c5c9cf;font-size:15px;line-height:1.7;">${payload.intro}</p>
      </div>

      <div style="padding:28px;">
        <div style="padding:18px;border:1px solid rgba(201,168,76,0.18);background:rgba(201,168,76,0.06);color:#efe2b2;font-size:15px;line-height:1.7;">
          ${payload.highlight}
        </div>

        <div style="margin-top:26px;">
          <a href="${payload.primaryHref}" style="display:inline-block;padding:14px 22px;background:#c9a84c;color:#111111;text-decoration:none;font-size:12px;letter-spacing:0.18em;text-transform:uppercase;font-weight:700;">
            ${payload.primaryLabel}
          </a>
          <a href="${payload.secondaryHref}" style="display:inline-block;margin-left:10px;padding:14px 22px;border:1px solid rgba(201,168,76,0.4);color:#f4efe3;text-decoration:none;font-size:12px;letter-spacing:0.18em;text-transform:uppercase;">
            ${payload.secondaryLabel}
          </a>
        </div>

        <p style="margin:26px 0 0;color:#c5c9cf;font-size:14px;line-height:1.7;">${payload.closing}</p>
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
