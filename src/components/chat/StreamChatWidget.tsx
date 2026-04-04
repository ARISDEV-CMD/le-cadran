'use client'

import { useEffect, useState } from 'react'
import { StreamChat, Channel as StreamChannel } from 'stream-chat'
import {
  Chat,
  Channel,
  Window,
  ChannelHeader,
  MessageList,
  MessageInput,
  MessageInputProps
} from 'stream-chat-react'
import 'stream-chat-react/dist/css/v2/index.css' // Mode CSS moderne
import { MessageCircle, X } from 'lucide-react'
import { useSession } from 'next-auth/react'
import { cn } from '@/lib/utils'
import { toast } from 'react-hot-toast'

const apiKey = process.env.NEXT_PUBLIC_STREAM_API_KEY || ''

export default function StreamChatWidget() {
  const [client, setClient] = useState<StreamChat | null>(null)
  const [channel, setChannel] = useState<StreamChannel | null>(null)

  const [isOpen, setIsOpen] = useState(false)
  const [isInitializing, setIsInitializing] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [unreadCount, setUnreadCount] = useState(0)

  const { data: session } = useSession()

  useEffect(() => {
    // Initialiser le chat dès que possible pour avoir les notifications de messages entrants
    if (client || isInitializing) return

    if (!apiKey) {
      setError('La clé API Stream (NEXT_PUBLIC_STREAM_API_KEY) n\'est pas définie.')
      return
    }

    let visitorToken = ''
    if (typeof window !== 'undefined') {
      visitorToken = localStorage.getItem('lc_visitor_token') || ''
      if (!visitorToken) {
        visitorToken = Math.random().toString(36).substring(2, 10)
        localStorage.setItem('lc_visitor_token', visitorToken)
      }
    }

    const initChat = async () => {
      setIsInitializing(true)
      try {
        const payload = session?.user?.id
          ? {} // Si connecté, le backend verra le session cookie
          : { visitorId: visitorToken, name: `Invité ${visitorToken.slice(0, 4)}` }

        const res = await fetch('/api/stream/token', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        })

        if (!res.ok) {
          const data = await res.json()
          throw new Error(data.error || 'Erreur token')
        }

        const authData = await res.json()

        const chatClient = StreamChat.getInstance(apiKey)

        // Connect the user
        await chatClient.connectUser(
          {
            id: authData.userId,
            name: authData.name,
            image: session?.user?.image || undefined,
          },
          authData.token
        )

        // Créer ou joindre un un salon de messagerie unique de "support"
        const channelId = `support-${authData.userId}`
        const supportChannel = chatClient.channel('messaging', channelId, {
          name: 'Service Client - Le Cadran',
          members: [authData.userId],
        } as Record<string, any>)

        await supportChannel.watch()

        setClient(chatClient)
        setChannel(supportChannel)
        setUnreadCount(supportChannel.state.unreadCount)

        // Écouter les nouveaux messages pour mettre à jour le badge et afficher un toast
        const handleNewMessage = (event: any) => {
          if (!isOpen && event.message?.user?.id !== authData.userId) {
            setUnreadCount((prev) => prev + 1)
            
            // Afficher une notification visuelle instantanée (Toast)
            toast.success(`Message du support: ${event.message.text?.substring(0, 50)}${event.message.text?.length > 50 ? '...' : ''}`, {
              duration: 4000,
              icon: '💬',
            })
          }
        }

        supportChannel.on('message.new', handleNewMessage)

      } catch (err: any) {
        console.error('Erreur Chat Init:', err)
        setError('Impossible de se connecter au serveur de chat.')
      } finally {
        setIsInitializing(false)
      }
    }

    void initChat()
  }, [client, isInitializing, session, isOpen])

  // Reset unread count when opening the chat
  useEffect(() => {
    if (isOpen && channel && unreadCount > 0) {
      void channel.markRead()
      setUnreadCount(0)
    }
  }, [isOpen, channel, unreadCount])

  // Écouter l'événement global d'ouverture du chat (depuis la Navbar)
  useEffect(() => {
    const handleOpen = () => setIsOpen(true)
    window.addEventListener('open-support-chat', handleOpen)
    return () => window.removeEventListener('open-support-chat', handleOpen)
  }, [])

  // Clean up on component unmount
  useEffect(() => {
    return () => {
      if (client) {
        // Disconnect implicitly or just let it close
      }
    }
  }, [client])

  // Custom styling rules for the Stream UI wrapper to match the project's aesthetics (Blue / Gold / Teal)
  const getThemeWrapperClass = () => {
    return "str-chat__theme-light relative flex flex-col h-full bg-[#fcfdff]"
  }

  return (
    <>
      <button
        onClick={() => setIsOpen(!isOpen)}
        className={cn(
          "fixed bottom-20 right-4 sm:bottom-6 sm:right-6 z-[60] flex h-14 w-14 items-center justify-center rounded-full shadow-2xl transition-all duration-300 hover:scale-105 active:scale-95",
          isOpen ? "bg-[#0d1b3e] text-white" : "bg-[#0f8f85] text-white border-2 border-[#16a398]"
        )}
      >
        {isOpen ? <X size={24} /> : <MessageCircle size={24} />}
        
        {!isOpen && unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 flex h-6 w-6 items-center justify-center rounded-full bg-red-500 text-[10px] font-bold text-white shadow-lg animate-in zoom-in duration-300">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {/* Rendu principal du chat */}
      <div
        className={cn(
          "fixed bottom-0 left-0 w-full z-[55] sm:bottom-24 sm:right-6 sm:left-auto sm:w-[380px] h-[85vh] sm:h-[600px] overflow-hidden rounded-t-[18px] sm:rounded-xl shadow-2xl transition-transform duration-300 transform bg-[#fcfdff] border border-[#e2e8f0]",
          isOpen ? "translate-y-0 opacity-100" : "translate-y-full opacity-0 pointer-events-none"
        )}
      >
        {!client && !error && (
          <div className="flex h-full flex-col items-center justify-center p-6 space-y-4">
            <div className="w-10 h-10 border-4 border-[#0f8f85]/30 border-t-[#0f8f85] rounded-full animate-spin" />
            <p className="text-xs font-bold uppercase tracking-widest text-[#0d1b3e]">Connexion au conseiller...</p>
          </div>
        )}

        {error && (
          <div className="flex h-full flex-col items-center justify-center p-6 text-center">
            <div className="w-12 h-12 bg-red-100 text-red-500 rounded-full flex items-center justify-center mb-4">
              <X size={24} />
            </div>
            <p className="text-sm font-bold text-[#0d1b3e]">{error}</p>
            <p className="text-xs text-[#637089] mt-2">Notre équipe de support est temporairement indisponible via ce canal.</p>
          </div>
        )}

        {client && channel && (
          <div className="h-full w-full chat-wrapper-lecadran">
            <Chat client={client} theme="messaging light">
              <Channel channel={channel}>
                <Window>
                  <ChannelHeader
                    title="Service Client"
                    image="/images/le-cadran-logo.png"
                  />
                  <MessageList />
                  <MessageInput focus />
                </Window>
              </Channel>
            </Chat>
          </div>
        )}

        {/* Inject CSS override pour matcher le style Le Cadran global sans modifier les sources stream */}
        <style dangerouslySetInnerHTML={{
          __html: `
           .chat-wrapper-lecadran .str-chat__header-livestream {
             background-color: #0d1b3e !important;
             color: #fff !important;
             border-bottom: none !important;
           }
           .chat-wrapper-lecadran .str-chat__list {
             background-color: #f7f9fc !important;
           }
           .chat-wrapper-lecadran .str-chat__message-simple--me .str-chat__message-inner {
             background-color: #0f8f85 !important;
             color: #fff !important;
           }
           .chat-wrapper-lecadran .str-chat__input-flat-wrapper {
             border-top: 1px solid #e2e8f0;
             padding: 12px;
             background: #fff;
           }
        `}} />
      </div>
    </>
  )
}
