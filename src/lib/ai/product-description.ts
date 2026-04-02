import { GoogleGenAI } from '@google/genai'

import { normalizeProductDescription } from '@/lib/product-format'

export type ProductDescriptionGenerationInput = {
  name: string
  categoryName?: string | null
  brandName?: string | null
  price?: number | null
  comparePrice?: number | null
  tags?: string[]
  specs?: Array<{ label: string; value: string }>
  currentDescription?: string | null
}

const DEFAULT_MODEL = 'gemini-2.5-flash'

function getGeminiApiKey() {
  return (process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY || '').trim()
}

export function isProductDescriptionGenerationConfigured() {
  return Boolean(getGeminiApiKey())
}

function buildPrompt(input: ProductDescriptionGenerationInput) {
  const specsSection =
    input.specs && input.specs.length > 0
      ? input.specs.map((spec) => `- ${spec.label}: ${spec.value}`).join('\n')
      : '- Aucune caractéristique détaillée fournie'

  const tagsSection =
    input.tags && input.tags.length > 0 ? input.tags.map((tag) => `- ${tag}`).join('\n') : '- Aucun tag fourni'

  const priceSection = [
    input.price !== null && input.price !== undefined ? `- Prix actuel: ${input.price} FCFA` : '- Prix actuel: non renseigné',
    input.comparePrice !== null && input.comparePrice !== undefined
      ? `- Prix barré: ${input.comparePrice} FCFA`
      : '- Prix barré: non renseigné',
  ].join('\n')

  const existingDescription = normalizeProductDescription(input.currentDescription || '')

  return `
Tu rédiges une description produit e-commerce premium en français pour la boutique Le Cadran.

Contraintes:
- N'invente aucun détail absent des informations fournies.
- Si une information manque, n'en parle pas.
- Style premium, concret, crédible, fluide et vendeur.
- Pas d'emojis.
- Pas de hashtags.
- Pas de titre.
- Pas de markdown autre que des puces commençant par "- ".
- Évite les superlatifs creux et les promesses vagues.

Format de sortie strict:
1. Un court paragraphe d'ouverture en 1 ou 2 phrases.
2. Une ligne vide.
3. Entre 4 et 6 puces commençant par "- ".
4. Chaque puce doit rester concise.

Informations produit:
- Nom: ${input.name}
- Catégorie: ${input.categoryName || 'non renseignée'}
- Marque: ${input.brandName || 'non renseignée'}
${priceSection}

Caractéristiques:
${specsSection}

Tags / indices métier:
${tagsSection}

${
  existingDescription
    ? `Description existante à améliorer ou restructurer:
${existingDescription}`
    : 'Aucune description existante.'
}
`.trim()
}

export async function generateProductDescription(input: ProductDescriptionGenerationInput) {
  const apiKey = getGeminiApiKey()

  if (!apiKey) {
    throw new Error("La génération IA n'est pas configurée. Ajoutez GEMINI_API_KEY ou GOOGLE_API_KEY.")
  }

  const model = (process.env.GEMINI_PRODUCT_DESCRIPTION_MODEL || DEFAULT_MODEL).trim() || DEFAULT_MODEL
  const ai = new GoogleGenAI({ apiKey })

  const response = await ai.models.generateContent({
    model,
    contents: buildPrompt(input),
    config: {
      temperature: 0.7,
      maxOutputTokens: 700,
    },
  })

  const description = normalizeProductDescription(response.text ?? '')

  if (!description) {
    throw new Error("L'IA n'a pas renvoyé de description exploitable.")
  }

  return {
    description,
    model,
  }
}
