import { NextResponse } from 'next/server'
import { getCollection } from '@/lib/mongodb'
import { auth } from '@/lib/auth'

export async function POST(req: Request) {
  try {
    const session = await auth()
    const body = await req.json()
    
    const collection = await getCollection('behavioral_logs')
    
    const logEntry = {
      eventType: 'cookie_consent',
      userId: session?.user?.id ?? null,
      anonymousId: body.anonymousId || null,
      data: {
        analytics: body.analytics,
        marketing: body.marketing,
        personalization: body.personalization,
        version: body.version,
      },
      userAgent: req.headers.get('user-agent'),
      ip: req.headers.get('x-forwarded-for') || 'unknown',
      timestamp: new Date(),
    }

    await collection.insertOne(logEntry)

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('[COOKIE_LOG_ERROR]', error)
    return NextResponse.json({ error: 'Erreur de logging' }, { status: 500 })
  }
}
