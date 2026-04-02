import { GoogleGenAI, Type, createPartFromBase64, createUserContent } from '@google/genai'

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
  imageUrls?: string[]
}

export type ProductVisualAnalysis = {
  productType: string
  overallStyle: string
  summary: string
  observedColors: string[]
  observedMaterials: string[]
  observedFinishes: string[]
  dialDetails: string[]
  braceletDetails: string[]
  silhouetteDetails: string[]
  distinctiveDetails: string[]
  cautions: string[]
  confidence: 'low' | 'medium' | 'high'
}

const DEFAULT_MODEL = 'gemini-2.5-flash'

function getGeminiApiKey() {
  return (process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY || '').trim()
}

export function isProductDescriptionGenerationConfigured() {
  return Boolean(getGeminiApiKey())
}

function buildDescriptionPrompt(input: ProductDescriptionGenerationInput, analysis: ProductVisualAnalysis | null) {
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
  const analysisSection = analysis
    ? `Analyse visuelle fiable à utiliser avec priorité:
- Type observé: ${analysis.productType}
- Style global: ${analysis.overallStyle}
- Résumé visuel: ${analysis.summary}
- Couleurs visibles: ${analysis.observedColors.join(', ') || 'non déterminées'}
- Matières visibles: ${analysis.observedMaterials.join(', ') || 'non déterminées'}
- Finitions visibles: ${analysis.observedFinishes.join(', ') || 'non déterminées'}
- Détails cadran/face: ${analysis.dialDetails.join(', ') || 'non déterminés'}
- Détails bracelet: ${analysis.braceletDetails.join(', ') || 'non déterminés'}
- Silhouette / boîtier: ${analysis.silhouetteDetails.join(', ') || 'non déterminés'}
- Détails distinctifs: ${analysis.distinctiveDetails.join(', ') || 'non déterminés'}
- Précautions: ${analysis.cautions.join(', ') || 'aucune'}
- Niveau de confiance: ${analysis.confidence}`
    : "Aucune analyse visuelle exploitable n'est disponible."

  return `
Tu rédiges une description produit e-commerce premium en français pour la boutique Le Cadran.

Contraintes:
- N'invente aucun détail absent des informations fournies.
- Si une information manque, n'en parle pas.
- Utilise les images pour décrire le style visible, les couleurs, la silhouette, le bracelet, le cadran ou la finition seulement si ces éléments sont réellement perceptibles.
- Si un détail visuel est ambigu, omets-le au lieu de deviner.
- Ne transforme jamais une montre classique en montre connectée si ce n'est pas explicitement confirmé.
- Style premium, concret, crédible, fluide et vendeur, jamais générique.
- Pas d'emojis.
- Pas de hashtags.
- Pas de titre.
- Pas de markdown autre que des puces commençant par "- ".
- Évite les superlatifs creux et les promesses vagues.
- Ne produis pas de phrases vides comme "conçue pour votre quotidien" sans élément concret derrière.
- Si l'analyse visuelle mentionne un doute ou une ambiguïté, reste prudent et n'affirme rien de risqué.

Format de sortie strict:
1. Un premier paragraphe court de 2 phrases maximum, orienté produit.
2. Une ligne vide.
3. Un second paragraphe court de 1 à 2 phrases maximum, orienté usage, style ou perception visuelle.
4. Une ligne vide.
5. Entre 4 et 6 puces commençant par "- ".
6. Chaque puce doit rester concise, informative et spécifique.

Informations produit:
- Nom: ${input.name}
- Catégorie: ${input.categoryName || 'non renseignée'}
- Marque: ${input.brandName || 'non renseignée'}
${priceSection}

Caractéristiques:
${specsSection}

Tags / indices métier:
${tagsSection}

Analyse visuelle:
${analysisSection}

${
  existingDescription
    ? `Description existante à améliorer ou restructurer:
${existingDescription}`
    : 'Aucune description existante.'
}
`.trim()
}

function buildVisualAnalysisPrompt(input: ProductDescriptionGenerationInput) {
  return `
Tu observes des images produit pour une boutique premium de montres et bijoux.

Mission:
- Décrire seulement ce qui est visuellement observable.
- Ne jamais inventer une fonctionnalité technique invisible.
- Ne jamais qualifier l'article de "montre connectée" sauf si l'interface ou des indices évidents le prouvent visuellement.
- Si le produit ou un détail est ambigu, ajoute cette prudence dans "cautions".

Retour attendu:
- JSON strict uniquement.
- Pas de texte avant ou après le JSON.

Contexte utile:
- Nom déclaré: ${input.name}
- Catégorie déclarée: ${input.categoryName || 'non renseignée'}
- Marque déclarée: ${input.brandName || 'non renseignée'}
`.trim()
}

const visualAnalysisSchema = {
  type: Type.OBJECT,
  propertyOrdering: [
    'productType',
    'overallStyle',
    'summary',
    'observedColors',
    'observedMaterials',
    'observedFinishes',
    'dialDetails',
    'braceletDetails',
    'silhouetteDetails',
    'distinctiveDetails',
    'cautions',
    'confidence',
  ],
  required: ['productType', 'overallStyle', 'summary', 'confidence'],
  properties: {
    productType: {
      type: Type.STRING,
      description: "Type d'article observé visuellement, par exemple montre analogique, montre habillée, bracelet, collier.",
    },
    overallStyle: {
      type: Type.STRING,
      description: 'Impression stylistique globale visible.',
    },
    summary: {
      type: Type.STRING,
      description: 'Résumé visuel en une ou deux phrases.',
    },
    observedColors: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
    },
    observedMaterials: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
    },
    observedFinishes: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
    },
    dialDetails: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
    },
    braceletDetails: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
    },
    silhouetteDetails: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
    },
    distinctiveDetails: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
    },
    cautions: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
    },
    confidence: {
      type: Type.STRING,
      format: 'enum',
      enum: ['low', 'medium', 'high'],
    },
  },
} as const

function getAllowedImageMimeType(value: string | null) {
  const mimeType = (value || '').split(';')[0].trim().toLowerCase()

  return [
    'image/jpeg',
    'image/png',
    'image/webp',
    'image/heic',
    'image/heif',
    'image/gif',
    'image/bmp',
    'image/tiff',
  ].includes(mimeType)
    ? mimeType
    : null
}

async function loadImageParts(imageUrls: string[] | undefined) {
  const urls = (imageUrls || []).map((url) => url.trim()).filter(Boolean).slice(0, 2)
  const parts = []

  for (const url of urls) {
    try {
      const parsed = new URL(url)
      if (!['http:', 'https:'].includes(parsed.protocol)) continue

      const response = await fetch(url, { cache: 'no-store' })
      if (!response.ok) continue

      const mimeType = getAllowedImageMimeType(response.headers.get('content-type'))
      if (!mimeType) continue

      const arrayBuffer = await response.arrayBuffer()
      const buffer = Buffer.from(arrayBuffer)
      if (buffer.length === 0 || buffer.length > 7 * 1024 * 1024) continue

      parts.push(createPartFromBase64(buffer.toString('base64'), mimeType))
    } catch (error) {
      console.warn('[PRODUCT_DESCRIPTION_IMAGE_FETCH]', url, error)
    }
  }

  return parts
}

function parseJsonText<T>(value: string): T {
  const trimmed = value.trim()
  const start = trimmed.indexOf('{')
  const end = trimmed.lastIndexOf('}')
  const json = start >= 0 && end >= start ? trimmed.slice(start, end + 1) : trimmed

  return JSON.parse(json) as T
}

function tryParseJsonText<T>(value: string) {
  try {
    return parseJsonText<T>(value)
  } catch (error) {
    console.warn('[PRODUCT_VISUAL_ANALYSIS_JSON_PARSE]', error)
    return null
  }
}

function normalizeStringList(value: unknown, limit = 6) {
  if (!Array.isArray(value)) return []

  return value
    .map((item) => (typeof item === 'string' ? item.trim() : ''))
    .filter(Boolean)
    .slice(0, limit)
}

function sanitizeVisualAnalysis(value: unknown): ProductVisualAnalysis {
  const source = (value && typeof value === 'object' ? value : {}) as Record<string, unknown>
  const rawConfidence = typeof source.confidence === 'string' ? source.confidence.trim().toLowerCase() : 'low'
  const confidence =
    rawConfidence === 'high' || rawConfidence === 'medium' || rawConfidence === 'low' ? rawConfidence : 'low'

  return {
    productType: typeof source.productType === 'string' ? source.productType.trim() || 'Produit horloger ou bijou' : 'Produit horloger ou bijou',
    overallStyle: typeof source.overallStyle === 'string' ? source.overallStyle.trim() || 'Style non déterminé' : 'Style non déterminé',
    summary: typeof source.summary === 'string' ? source.summary.trim() || 'Analyse visuelle indisponible.' : 'Analyse visuelle indisponible.',
    observedColors: normalizeStringList(source.observedColors),
    observedMaterials: normalizeStringList(source.observedMaterials),
    observedFinishes: normalizeStringList(source.observedFinishes),
    dialDetails: normalizeStringList(source.dialDetails),
    braceletDetails: normalizeStringList(source.braceletDetails),
    silhouetteDetails: normalizeStringList(source.silhouetteDetails),
    distinctiveDetails: normalizeStringList(source.distinctiveDetails),
    cautions: normalizeStringList(source.cautions),
    confidence,
  }
}

async function analyzeProductVisuals(
  ai: GoogleGenAI,
  model: string,
  input: ProductDescriptionGenerationInput,
  imageParts: Awaited<ReturnType<typeof loadImageParts>>
) {
  if (imageParts.length === 0) return null

  try {
    const response = await ai.models.generateContent({
      model,
      contents: createUserContent([buildVisualAnalysisPrompt(input), ...imageParts]),
      config: {
        temperature: 0.2,
        topP: 0.8,
        maxOutputTokens: 700,
        responseMimeType: 'application/json',
        responseSchema: visualAnalysisSchema,
      },
    })

    const rawAnalysis = tryParseJsonText<Record<string, unknown>>(response.text ?? '{}')
    return rawAnalysis ? sanitizeVisualAnalysis(rawAnalysis) : null
  } catch (error) {
    console.warn('[PRODUCT_VISUAL_ANALYSIS_FAILED]', error)
    return null
  }
}

export async function generateProductDescription(input: ProductDescriptionGenerationInput) {
  const apiKey = getGeminiApiKey()

  if (!apiKey) {
    throw new Error("La génération IA n'est pas configurée. Ajoutez GEMINI_API_KEY ou GOOGLE_API_KEY.")
  }

  const model = (process.env.GEMINI_PRODUCT_DESCRIPTION_MODEL || DEFAULT_MODEL).trim() || DEFAULT_MODEL
  const ai = new GoogleGenAI({ apiKey })
  const imageParts = await loadImageParts(input.imageUrls)
  const analysis = await analyzeProductVisuals(ai, model, input, imageParts)

  const response = await ai.models.generateContent({
    model,
    contents: createUserContent([buildDescriptionPrompt(input, analysis)]),
    config: {
      temperature: 0.45,
      topP: 0.9,
      maxOutputTokens: 900,
    },
  })

  const description = normalizeProductDescription(response.text ?? '')

  if (!description) {
    throw new Error("L'IA n'a pas renvoyé de description exploitable.")
  }

  return {
    description,
    model,
    pipeline: analysis ? 'visual-analysis+copywriting' : 'copywriting-only',
    analysis,
  }
}
