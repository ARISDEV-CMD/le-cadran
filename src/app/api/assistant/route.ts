import { NextRequest, NextResponse } from 'next/server'
import { generateText, tool } from 'ai'
import { createGoogleGenerativeAI } from '@ai-sdk/google'
import { z } from 'zod'
import { auth } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { getProductListing } from '@/lib/products'
import { ORDER_STATUS_LABELS } from '@/lib/utils'
import type { AssistantAction, AssistantClientMessage } from '@/lib/assistant/types'
import { getCollection } from '@/lib/mongodb'

type AssistantToolOutput = {
  actions?: AssistantAction[]
}

const requestSchema = z.object({
  messages: z
    .array(
      z.object({
        id: z.string().optional(),
        role: z.enum(['user', 'assistant']),
        content: z.string(),
      })
    )
    .min(1),
})

function getAssistantModel() {
  const apiKey =
    process.env.GEMINI_API_KEY ||
    process.env.GOOGLE_GENERATIVE_AI_API_KEY ||
    process.env.GOOGLE_API_KEY
  if (!apiKey) return null

  const provider = createGoogleGenerativeAI({ apiKey })
  const modelId = process.env.GEMINI_STORE_ASSISTANT_MODEL || 'gemini-2.5-flash'
  return provider(modelId)
}

function buildConversationPrompt(messages: AssistantClientMessage[]) {
  return messages
    .slice(-10)
    .map((message) => `${message.role === 'user' ? 'Client' : 'Assistant'}: ${message.content}`)
    .join('\n')
}

function normalizeActions(toolResults: Array<{ output?: AssistantToolOutput | null }>) {
  const seen = new Set<string>()
  const actions: AssistantAction[] = []

  for (const result of toolResults) {
    for (const action of result.output?.actions ?? []) {
      const key = `${action.type}:${action.label}:${'href' in action ? action.href : ''}`
      if (seen.has(key)) continue
      seen.add(key)
      actions.push(action)
    }
  }

  return actions
}

function toStatusLabel(status: string) {
  return ORDER_STATUS_LABELS[status] ?? status
}

function getAssistantErrorDetails(error: unknown) {
  if (error instanceof Error) {
    const message = error.message || 'Erreur inconnue'

    if (
      /api key|unauthorized|forbidden|permission|auth/i.test(message)
    ) {
      return {
        status: 503,
        clientMessage:
          "L assistant IA n est pas correctement configure en production. Verifiez la cle Google AI.",
      }
    }

    if (/429|quota|rate limit|resource exhausted/i.test(message)) {
      return {
        status: 503,
        clientMessage:
          "L assistant IA est temporairement surcharge. Merci de reessayer dans un instant.",
      }
    }

    if (/fetch failed|timeout|econn|network/i.test(message)) {
      return {
        status: 502,
        clientMessage:
          "L assistant IA n arrive pas a joindre son service de reponse pour le moment.",
      }
    }

    if (/prisma|database|connection/i.test(message)) {
      return {
        status: 503,
        clientMessage:
          "L assistant IA n a pas pu acceder aux donnees du catalogue pour le moment.",
      }
    }
  }

  return {
    status: 500,
    clientMessage:
      "L assistant IA a rencontre une erreur inattendue. Merci de reessayer dans un instant.",
  }
}

export async function POST(req: NextRequest) {
  try {
    const model = getAssistantModel()

    if (!model) {
      return NextResponse.json(
        { error: "Le modele assistant n'est pas configure. Ajoutez GEMINI_API_KEY." },
        { status: 503 }
      )
    }

    const parsed = requestSchema.safeParse(await req.json())
    if (!parsed.success) {
      return NextResponse.json({ error: 'Requete assistant invalide.' }, { status: 400 })
    }

    const messages = parsed.data.messages as AssistantClientMessage[]
    const session = await auth()
    const userId = session?.user?.id ?? null
    const userName = session?.user?.name?.trim() || 'Client'

    const { text, toolResults } = await generateText({
      model,
      temperature: 0.3,
      system: `
Tu es l'assistant commercial de Le Cadran.
Tu aides a choisir un produit, preparer un panier, suivre une commande et orienter vers un conseiller humain.

Regles importantes:
- Reponds en francais, ton premium, rassurant et concis.
- Tu peux formater proprement tes reponses quand cela aide la lecture:
  utilise **mot** pour le gras, _mot_ pour l italique, * pour une liste simple
  et 1. 2. pour une liste numerotee.
- Affiche ce format directement dans la reponse finale, sans expliquer le markdown.
- N'invente jamais un produit, un stock ou un statut. Utilise les tools quand il faut verifier.
- Pour un achat, commence par comprendre le besoin (style, budget, marque, usage), puis utilise searchProducts.
- Tu peux ajouter un produit au panier seulement si le client a clairement confirme son choix.
- Tu ne crees pas la commande finale toi-meme: tu prepares le panier puis tu rediriges vers panier ou paiement.
- Pour le suivi, utilise getOrderStatus.
- Pour parler a un humain ou demander un conseil sur mesure, utilise connectSupport.
- Si le client n'est pas connecte pour une action privee, explique-le calmement et propose la connexion.
- Quand un tool renvoie des actions, appuie-toi dessus dans ta reponse.

Contexte client:
- Nom: ${userName}
- Connecte: ${userId ? 'oui' : 'non'}
`.trim(),
      prompt: buildConversationPrompt(messages),
      tools: {
        searchProducts: tool({
          description:
            'Recherche des produits du catalogue en fonction d un besoin, d une categorie ou d un budget.',
          inputSchema: z.object({
            query: z.string().min(2).describe('besoin exprime par le client'),
            category: z.string().optional().describe('slug de categorie si connu'),
            budgetMax: z.number().optional().describe('budget maximum en FCFA'),
            limit: z.number().int().min(1).max(6).default(4),
          }),
          execute: async ({
            query,
            category,
            budgetMax,
            limit,
          }: {
            query: string
            category?: string
            budgetMax?: number
            limit: number
          }) => {
            const listing = await getProductListing({
              search: query,
              category: category ?? null,
              maxPrice: budgetMax,
              inStock: true,
              pageSize: limit,
              page: 1,
            })

            const items = listing.data.map((product) => ({
              id: product.id,
              name: product.name,
              slug: product.slug,
              price: product.price,
              brand: product.brand?.name ?? null,
              category: product.category?.name ?? null,
              inStock: product.stock > 0,
            }))

            const params = new URLSearchParams()
            params.set('search', query)
            if (category) params.set('category', category)
            if (budgetMax) params.set('maxPrice', String(budgetMax))

            const actions: AssistantAction[] = [
              {
                type: 'link',
                label: 'Voir les resultats',
                href: `/shop/products?${params.toString()}`,
              },
              ...items.slice(0, 3).map((item) => ({
                type: 'link' as const,
                label: item.name,
                href: `/shop/products/${item.slug}`,
              })),
            ]

            return {
              summary:
                items.length > 0
                  ? `${items.length} produit(s) pertinent(s) trouves.`
                  : 'Aucun produit correspondant pour le moment.',
              total: listing.total,
              items,
              actions,
            }
          },
        }),
        addProductToCart: tool({
          description:
            'Ajoute un produit confirme au panier du client pour preparer sa commande.',
          inputSchema: z.object({
            productId: z.string().describe('identifiant du produit choisi'),
            quantity: z.number().int().min(1).max(5).default(1),
            variantId: z.string().optional().describe('identifiant de variante si necessaire'),
          }),
          execute: async ({
            productId,
            quantity,
            variantId,
          }: {
            productId: string
            quantity: number
            variantId?: string
          }) => {
            if (!userId) {
              return {
                ok: false,
                message:
                  'Le client doit se connecter avant que je puisse preparer son panier.',
                actions: [
                  {
                    type: 'link' as const,
                    label: 'Se connecter',
                    href: '/auth/connexion?reason=cart',
                  },
                ],
              }
            }

            const product = await prisma.product.findUnique({
              where: { id: productId },
              select: {
                id: true,
                name: true,
                slug: true,
                isActive: true,
                stock: true,
                variants: {
                  select: { id: true, name: true, value: true, stock: true },
                },
              },
            })

            if (!product || !product.isActive) {
              return {
                ok: false,
                message: 'Le produit demande est introuvable ou inactif.',
              }
            }

            const normalizedVariantId =
              typeof variantId === 'string' && variantId.trim().length > 0 ? variantId : null
            const variant = normalizedVariantId
              ? product.variants.find((item) => item.id === normalizedVariantId) ?? null
              : null

            if (normalizedVariantId && !variant) {
              return {
                ok: false,
                message: 'La variante choisie est introuvable.',
              }
            }

            if (!normalizedVariantId && product.variants.length > 0) {
              return {
                ok: false,
                message:
                  'Ce produit a plusieurs variantes. Il faut preciser celle a ajouter au panier.',
                availableVariants: product.variants.map((item) => ({
                  id: item.id,
                  label: `${item.name}: ${item.value}`,
                })),
              }
            }

            const stock = variant?.stock ?? product.stock
            if (quantity > stock) {
              return {
                ok: false,
                message: 'Le stock disponible est insuffisant pour cette quantite.',
              }
            }

            const existing = await prisma.cartItem.findFirst({
              where: {
                userId,
                productId,
                variantId: normalizedVariantId,
              },
              orderBy: { createdAt: 'asc' },
              select: { id: true, quantity: true },
            })

            const nextQuantity = (existing?.quantity ?? 0) + quantity
            if (nextQuantity > stock) {
              return {
                ok: false,
                message: 'La quantite totale demandee depasse le stock disponible.',
              }
            }

            if (existing) {
              await prisma.cartItem.update({
                where: { id: existing.id },
                data: { quantity: nextQuantity },
              })
            } else {
              await prisma.cartItem.create({
                data: {
                  userId,
                  productId,
                  variantId: normalizedVariantId,
                  quantity,
                },
              })
            }

            return {
              ok: true,
              message: `${product.name} a ete ajoute au panier.`,
              actions: [
                { type: 'link' as const, label: 'Voir mon panier', href: '/shop/cart' },
                { type: 'link' as const, label: 'Passer au paiement', href: '/shop/checkout' },
              ],
            }
          },
        }),
        getOrderStatus: tool({
          description:
            'Recupere le statut d une commande du client a partir du numero de commande ou de la plus recente.',
          inputSchema: z.object({
            orderNumber: z.string().optional().describe('numero visible par le client'),
          }),
          execute: async ({ orderNumber }: { orderNumber?: string }) => {
            if (!userId) {
              return {
                ok: false,
                message: 'Le client doit se connecter pour suivre une commande.',
                actions: [
                  {
                    type: 'link' as const,
                    label: 'Se connecter',
                    href: '/auth/connexion?reason=orders',
                  },
                ],
              }
            }

            const where = orderNumber?.trim()
              ? { userId, orderNumber: orderNumber.trim() }
              : { userId }

            const order = await prisma.order.findFirst({
              where,
              orderBy: orderNumber?.trim() ? undefined : { createdAt: 'desc' },
              select: {
                id: true,
                orderNumber: true,
                status: true,
                paymentStatus: true,
                total: true,
                createdAt: true,
                updatedAt: true,
              },
            })

            if (!order) {
              return {
                ok: false,
                message: 'Aucune commande correspondante n a ete trouvee.',
                actions: [{ type: 'link' as const, label: 'Mes commandes', href: '/shop/orders' }],
              }
            }

            return {
              ok: true,
              order: {
                id: order.id,
                orderNumber: order.orderNumber,
                status: order.status,
                statusLabel: toStatusLabel(order.status),
                paymentStatus: order.paymentStatus,
                total: order.total,
                updatedAt: order.updatedAt,
              },
              actions: [
                {
                  type: 'link' as const,
                  label: 'Suivre cette commande',
                  href: `/shop/orders/${order.id}`,
                },
                { type: 'link' as const, label: 'Voir mes commandes', href: '/shop/orders' },
              ],
            }
          },
        }),
        connectSupport: tool({
          description:
            'Propose l ouverture du support humain pour un conseil personnalise ou un besoin special.',
          inputSchema: z.object({
            topic: z.string().optional().describe('raison de la mise en relation'),
          }),
          execute: async ({ topic }: { topic?: string }) => {
            return {
              ok: true,
              message: topic
                ? `Je peux vous orienter vers un conseiller pour ${topic}.`
                : 'Je peux vous mettre en relation avec un conseiller Le Cadran.',
              actions: [{ type: 'support' as const, label: 'Parler a un conseiller' }],
            }
          },
        }),
      },
    })

    const normalizedToolResults = (toolResults ?? []) as Array<{ output?: AssistantToolOutput | null }>
    const actions = normalizeActions(normalizedToolResults)

    // Save to MongoDB (asynchronous, don't await to not block response)
    void getCollection('ai_conversations').then(col => {
      col.insertOne({
        userId,
        userName,
        messages,
        reply: text?.trim(),
        actions,
        metadata: {
          timestamp: new Date(),
          userAgent: req.headers.get('user-agent'),
        }
      }).catch(err => console.error('[MONGO_SAVE_ERROR]', err))
    }).catch(err => console.error('[MONGO_CONN_ERROR]', err))

    return NextResponse.json({
      reply: text?.trim() || 'Je suis pret a vous aider.',
      actions,
    })
  } catch (error) {
    const { status, clientMessage } = getAssistantErrorDetails(error)

    console.error('[ASSISTANT_API]', {
      status,
      message: error instanceof Error ? error.message : 'unknown_error',
      stack: error instanceof Error ? error.stack : undefined,
    })

    return NextResponse.json({ error: clientMessage }, { status })
  }
}
