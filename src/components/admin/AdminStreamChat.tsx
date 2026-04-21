'use client'

import Loading01MotionIcon from '@/components/lottie/Loading01MotionIcon'
import { useEffect, useState } from 'react'
import { StreamChat } from 'stream-chat'
import { 
  Chat, 
  Channel, 
  Window, 
  ChannelHeader, 
  MessageList, 
  MessageInput,
  ChannelList
} from 'stream-chat-react'
import 'stream-chat-react/dist/css/v2/index.css'
import { useSession } from 'next-auth/react'

const apiKey = process.env.NEXT_PUBLIC_STREAM_API_KEY || ''

export default function AdminStreamChat() {
  const [client, setClient] = useState<StreamChat | null>(null)
  const [error, setError] = useState<string | null>(null)
  const { data: session } = useSession()

  useEffect(() => {
    if (client || !apiKey) {
      if (!apiKey) setError("Clé API Stream introuvable. Configurez NEXT_PUBLIC_STREAM_API_KEY dans votre fichier .env.")
      return
    }

    const initStream = async () => {
      try {
        const res = await fetch('/api/stream/token', { method: 'POST' })
        if (!res.ok) throw new Error('Échec génération token')
        const data = await res.json()

        const chatClient = StreamChat.getInstance(apiKey)
        
        await chatClient.connectUser(
          { id: data.userId, name: data.name, role: 'admin' },
          data.token
        )

        setClient(chatClient)
      } catch (err) {
        console.error('Admin stream init error:', err)
        setError("Impossible de s'authentifier au serveur de chat Admin.")
      }
    }

    void initStream()

    return () => {
      if (client) {
         // Disconnect to clean up connection
         // client.disconnectUser() // Commented to prevent hot-reload disconnections
      }
    }
  }, [client, session])

  if (error) {
    return (
      <div className="flex h-[calc(100vh-6rem)] items-center justify-center rounded-xl bg-white shadow-sm ring-1 ring-[#e2e8f0]">
        <div className="text-center text-red-500 font-medium">{error}</div>
      </div>
    )
  }

  if (!client) {
    return (
      <div className="flex h-[calc(100vh-6rem)] items-center justify-center rounded-xl bg-white shadow-sm ring-1 ring-[#e2e8f0]">
        <Loading01MotionIcon active className="h-8 w-8 text-[#0d1b3e]" size={32} />
      </div>
    )
  }

  const sort = { last_message_at: -1 as const }
  // Only show channels that include messaging where admin can see them
  const filters: any = { type: 'messaging' }

  return (
    <div className="h-[calc(100vh-6rem)] w-full overflow-hidden rounded-xl bg-white shadow-sm ring-1 ring-[#e2e8f0] admin-chat-override">
      <Chat client={client} theme="messaging light">
        <div className="flex h-full">
          {/* Liste des conversations à gauche */}
          <div className="w-1/3 min-w-[250px] border-r border-[#e2e8f0] bg-[#f8fafc]">
             <ChannelList 
               filters={filters} 
               sort={sort} 
             />
          </div>
          
          {/* Fenêtre de conversation à droite */}
          <div className="flex-1 h-full bg-[#fcfdff]">
            <Channel>
              <Window>
                <ChannelHeader />
                <MessageList />
                <MessageInput focus />
              </Window>
            </Channel>
          </div>
        </div>
      </Chat>

      {/* Basic Admin CSS injection matching the Dashboard */}
      <style dangerouslySetInnerHTML={{__html: `
        .admin-chat-override .str-chat__header-livestream {
          background-color: #fff !important;
          color: #0d1b3e !important;
          border-bottom: 1px solid #e2e8f0 !important;
        }
        .admin-chat-override .str-chat__channel-list {
          background-color: #f8fafc !important;
        }
        .admin-chat-override .str-chat__channel-preview-messenger--active {
          background-color: #edf2f7 !important;
          border-left: 4px solid #0f8f85 !important;
        }
      `}} />
    </div>
  )
}
