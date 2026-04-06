import { NextResponse } from 'next/server'
import { z } from 'zod'
import { getCollection } from '@/lib/mongodb'
import { auth } from '@/lib/auth'

const ReviewSchema = z.object({
  productId: z.string(),
  rating: z.number().min(1).max(5),
  comment: z.string().min(3).max(1000),
  userName: z.string().optional(),
})

export async function POST(req: Request) {
  try {
    const session = await auth()
    const body = await req.json()
    const { productId, rating, comment, userName } = ReviewSchema.parse(body)

    const collection = await getCollection('product_reviews')
    
    const review = {
      productId,
      userId: session?.user?.id ?? null,
      userName: userName || session?.user?.name || 'Client anonyme',
      rating,
      comment,
      status: 'pending', // Validation par défaut
      createdAt: new Date(),
    }

    const result = await collection.insertOne(review)

    return NextResponse.json({ 
      success: true, 
      id: result.insertedId,
      message: 'Avis enregistré avec succès. Il sera visible après modération.' 
    })
  } catch (error) {
    console.error('[REVIEWS_POST_ERROR]', error)
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: 'Données invalides' }, { status: 400 })
    }
    return NextResponse.json({ error: 'Erreur serveur' }, { status: 500 })
  }
}

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url)
    const productId = searchParams.get('productId')

    if (!productId) {
      return NextResponse.json({ error: 'ProductId requis' }, { status: 400 })
    }

    const collection = await getCollection('product_reviews')
    const reviews = await collection
      .find({ productId, status: 'approved' })
      .sort({ createdAt: -1 })
      .toArray()

    return NextResponse.json({ reviews })
  } catch (error) {
    console.error('[REVIEWS_GET_ERROR]', error)
    return NextResponse.json({ error: 'Erreur serveur' }, { status: 500 })
  }
}
