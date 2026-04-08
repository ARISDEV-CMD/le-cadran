/**
 * Helper pour envoyer des événements au serveur n8n.
 * 
 * Fonctionnement "fire-and-forget" : l'appel ne bloque jamais le site.
 * Si N8N_WEBHOOK_BASE_URL n'est pas configuré, rien ne se passe.
 */

const N8N_BASE = process.env.N8N_WEBHOOK_BASE_URL?.trim()
  .replace(/\/+$/, '')
  .replace(/\/webhook-test$/i, '/webhook')

type N8nEvent =
  | 'nouveau-lead'
  | 'nouvelle-commande'
  | 'conversation-ia'

/**
 * Envoie un événement à n8n via webhook.
 * Ne bloque pas l'exécution et ne lève jamais d'erreur.
 */
export async function notifyN8n(event: N8nEvent, data: Record<string, unknown>) {
  if (!N8N_BASE) return

  const url = `${N8N_BASE}/${event}`

  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...data,
        _event: event,
        _timestamp: new Date().toISOString(),
      }),
      cache: 'no-store',
      signal: AbortSignal.timeout(3000),
    })

    if (!response.ok) {
      const body = await response.text().catch(() => '')
      console.error(`[N8N_NOTIFY:${event}] HTTP ${response.status}`, body.slice(0, 300))
    }
  } catch (err) {
    console.error(`[N8N_NOTIFY:${event}]`, err instanceof Error ? err.message : err)
  }
}
