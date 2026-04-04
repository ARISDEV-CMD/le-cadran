import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/auth'

// Ensure we only initialize Stream sdk on the server dynamically
// to avoid breaking build types if stream-chat is missing
export async function POST(req: NextRequest) {
  try {
    const apiKey = process.env.NEXT_PUBLIC_STREAM_API_KEY
    const apiSecret = process.env.STREAM_API_SECRET

    if (!apiKey || !apiSecret) {
      return NextResponse.json(
        { error: 'Configuration Stream manquante dans le serveur.' }, 
        { status: 500 }
      )
    }

    const session = await auth()
    const body = await req.json().catch(() => ({}))
    const { visitorId, name } = body
    
    // Identifier la personne: soit utilisateur connecté, soit visiteur anonyme
    let userId = ''
    let userName = ''
    let userRole = 'user'

    if (session?.user?.id) {
      userId = session.user.id
      userName = session.user.name || 'Client Connecté'
      if (['ADMIN', 'SUPER_ADMIN'].includes((session.user as any).role)) {
        userRole = 'admin'
      }
    } else if (visitorId) {
      userId = `guest_${visitorId}`
      userName = name || 'Nouveau Client'
    } else {
      return NextResponse.json({ error: 'Identification requise (Session ou VisitorId)' }, { status: 400 })
    }

    // Sanitize userId (Stream allows a-z, A-Z, 0-9, _, -)
    userId = userId.replace(/[^a-zA-Z0-9_-]/g, '_')

    // Serveur Stream
    const { StreamChat } = await import('stream-chat')
    const serverClient = StreamChat.getInstance(apiKey, apiSecret)

    // Optionnel: Upsert l'utilisateur dans Stream pour synchroniser son nom/rôle immédiatement
    await serverClient.upsertUser({
      id: userId,
      name: userName,
      role: userRole,
    })

    // Générer le token valabe
    const token = serverClient.createToken(userId)

    return NextResponse.json({ 
      token, 
      userId, 
      name: userName, 
      role: userRole 
    }, { status: 200 })

  } catch (error: any) {
    console.error('Erreur token Stream:', error)
    return NextResponse.json(
      { error: 'Impossible de générer le token Stream.' }, 
      { status: 500 }
    )
  }
}
