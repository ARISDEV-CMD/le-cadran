'use client'

import Image from 'next/image'
import { useEffect, useState } from 'react'
import { useSession } from 'next-auth/react'
import { StreamChat, Channel as StreamChannel } from 'stream-chat'
import { Chat, Channel, Window, MessageList, MessageInput } from 'stream-chat-react'
import 'stream-chat-react/dist/css/v2/index.css'
import { MessageCircle, X } from 'lucide-react'
import { toast } from 'react-hot-toast'
import { cn } from '@/lib/utils'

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
    if (client || isInitializing) return

    if (!apiKey) {
      setError("La cle API Stream (NEXT_PUBLIC_STREAM_API_KEY) n'est pas definie.")
      return
    }

    let visitorToken = ''
    if (typeof window !== 'undefined') {
      visitorToken = localStorage.getItem('lc_visitor_token') || ''
      if (!visitorToken) {
        visitorToken = Math.random().toString(36).slice(2, 10)
        localStorage.setItem('lc_visitor_token', visitorToken)
      }
    }

    const initChat = async () => {
      setIsInitializing(true)

      try {
        const payload = session?.user?.id
          ? {}
          : { visitorId: visitorToken, name: `Invite ${visitorToken.slice(0, 4)}` }

        const res = await fetch('/api/stream/token', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        })

        if (!res.ok) {
          const data = await res.json()
          throw new Error(data.error || 'Erreur token')
        }

        const authData = await res.json()
        const chatClient = StreamChat.getInstance(apiKey)

        await chatClient.connectUser(
          {
            id: authData.userId,
            name: authData.name,
            image: session?.user?.image || undefined,
          },
          authData.token
        )

        const channelId = `support-${authData.userId}`
        const supportChannel = chatClient.channel('messaging', channelId, {
          name: 'Le Cadran',
          members: [authData.userId],
        } as Record<string, unknown>)

        await supportChannel.watch()

        setClient(chatClient)
        setChannel(supportChannel)
        setUnreadCount(supportChannel.state.unreadCount)

        const handleNewMessage = (event: any) => {
          if (!isOpen && event.message?.user?.id !== authData.userId) {
            setUnreadCount((prev) => prev + 1)

            toast.success(
              `Message du support: ${event.message.text?.substring(0, 50)}${event.message.text?.length > 50 ? '...' : ''}`,
              {
                duration: 4000,
                icon: '💬',
              }
            )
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
  }, [client, isInitializing, isOpen, session])

  useEffect(() => {
    if (isOpen && channel && unreadCount > 0) {
      void channel.markRead()
      setUnreadCount(0)
    }
  }, [channel, isOpen, unreadCount])

  useEffect(() => {
    const handleOpen = () => setIsOpen(true)
    window.addEventListener('open-support-chat', handleOpen)
    return () => window.removeEventListener('open-support-chat', handleOpen)
  }, [])

  return (
    <>
      {!isOpen && (
        <button
          onClick={() => setIsOpen(true)}
          className="fixed bottom-20 right-4 z-[60] flex h-14 w-14 items-center justify-center rounded-full border-2 border-[#16a398] bg-[#0f8f85] text-white shadow-2xl transition-all duration-300 hover:scale-105 active:scale-95 sm:bottom-6 sm:right-6"
          aria-label="Ouvrir la messagerie Le Cadran"
        >
          <MessageCircle size={24} />

          {unreadCount > 0 && (
            <span className="absolute -top-1 -right-1 flex h-6 w-6 items-center justify-center rounded-full bg-red-500 text-[10px] font-bold text-white shadow-lg animate-in zoom-in duration-300">
              {unreadCount > 9 ? '9+' : unreadCount}
            </span>
          )}
        </button>
      )}

      <div
        className={cn(
          'fixed bottom-0 left-0 z-[55] h-[85vh] w-full overflow-hidden rounded-t-[18px] border border-[#d9e2f1] bg-[#fcfdff] shadow-2xl transition-transform duration-300 sm:bottom-8 sm:left-auto sm:right-6 sm:h-[min(600px,calc(100vh-5rem))] sm:w-[392px] sm:rounded-xl',
          isOpen ? 'translate-y-0 opacity-100' : 'pointer-events-none translate-y-full opacity-0'
        )}
      >
        {!client && !error && (
          <div className="flex h-full flex-col items-center justify-center space-y-4 p-6">
            <div className="h-10 w-10 animate-spin rounded-full border-4 border-[#0f8f85]/30 border-t-[#0f8f85]" />
            <p className="text-xs font-bold uppercase tracking-widest text-[#0d1b3e]">
              Connexion au conseiller...
            </p>
          </div>
        )}

        {error && (
          <div className="flex h-full flex-col items-center justify-center p-6 text-center">
            <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-red-100 text-red-500">
              <X size={24} />
            </div>
            <p className="text-sm font-bold text-[#0d1b3e]">{error}</p>
            <p className="mt-2 text-xs text-[#637089]">
              Notre equipe est temporairement indisponible via ce canal.
            </p>
          </div>
        )}

        {client && channel && (
          <div className="chat-wrapper-lecadran h-full w-full">
            <Chat client={client} theme="messaging light">
              <Channel channel={channel}>
                <Window>
                  <div className="flex h-full flex-col overflow-hidden bg-[#f9fbff]">
                    <div className="flex items-center gap-3 border-b border-[#18305f] bg-[#0d1b3e] px-4 py-3 text-white">
                      <div className="flex h-11 w-11 items-center justify-center overflow-hidden rounded-full bg-white/10 ring-1 ring-white/15">
                        <Image
                          src="/favicon-192.png"
                          alt="Le Cadran"
                          width={32}
                          height={32}
                          className="h-8 w-8 rounded-full object-cover"
                        />
                      </div>

                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold uppercase tracking-[0.22em] text-white">
                          Le Cadran
                        </p>
                        <p className="text-xs text-white/65">Un conseiller vous repond</p>
                      </div>

                      <button
                        type="button"
                        onClick={() => setIsOpen(false)}
                        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-white/12 bg-white/8 text-white transition hover:bg-white/14"
                        aria-label="Fermer la messagerie"
                      >
                        <X size={20} />
                      </button>
                    </div>

                    <div className="chat-message-stage relative min-h-0 flex-1 overflow-hidden">
                      <div className="pointer-events-none absolute inset-0 z-0 flex items-center justify-center">
                        <Image
                          src="/favicon-192.png"
                          alt=""
                          width={220}
                          height={220}
                          className="h-40 w-40 rounded-full object-contain opacity-[0.05] sm:h-44 sm:w-44"
                        />
                      </div>

                      <div className="relative z-10 h-full">
                        <MessageList />
                      </div>
                    </div>

                    <MessageInput focus />
                  </div>
                </Window>
              </Channel>
            </Chat>
          </div>
        )}

        <style
          dangerouslySetInnerHTML={{
            __html: `
              .chat-wrapper-lecadran .str-chat__main-panel,
              .chat-wrapper-lecadran .str-chat__channel,
              .chat-wrapper-lecadran .str-chat__window,
              .chat-wrapper-lecadran .str-chat__list,
              .chat-wrapper-lecadran .str-chat__message-list-scroll,
              .chat-wrapper-lecadran .str-chat__virtual-list,
              .chat-wrapper-lecadran .str-chat__ul {
                background: transparent !important;
              }

              .chat-wrapper-lecadran .str-chat__avatar {
                display: none !important;
              }

              .chat-wrapper-lecadran .str-chat__message-simple--me .str-chat__message-inner {
                background: linear-gradient(135deg, rgba(13, 27, 62, 0.1), rgba(200, 163, 95, 0.18)) !important;
                border: none !important;
                box-shadow: none !important;
                color: #102347 !important;
              }

              .chat-wrapper-lecadran .str-chat__message-simple:not(.str-chat__message-simple--me) .str-chat__message-inner {
                background: rgba(255, 255, 255, 0.94) !important;
                border: 1px solid rgba(13, 27, 62, 0.06) !important;
                box-shadow: none !important;
                color: #102347 !important;
              }

              .chat-wrapper-lecadran .str-chat__message-text-inner,
              .chat-wrapper-lecadran .str-chat__message-bubble,
              .chat-wrapper-lecadran .str-chat__message-text {
                color: inherit !important;
              }

              .chat-wrapper-lecadran .str-chat__date-separator {
                color: rgba(16, 35, 71, 0.56) !important;
              }

              .chat-wrapper-lecadran .str-chat__input-flat-wrapper {
                border-top: 1px solid rgba(13, 27, 62, 0.08) !important;
                background: linear-gradient(180deg, rgba(255, 255, 255, 0.96), rgba(246, 249, 255, 0.98)) !important;
                padding: 12px 14px 14px !important;
              }

              .chat-wrapper-lecadran .str-chat__input-flat {
                background: rgba(255, 255, 255, 0.96) !important;
                border: 1px solid rgba(13, 27, 62, 0.1) !important;
                border-radius: 999px !important;
                box-shadow: none !important;
              }

              .chat-wrapper-lecadran .str-chat__textarea__textarea,
              .chat-wrapper-lecadran .str-chat__input-flat textarea {
                color: #102347 !important;
              }

              .chat-wrapper-lecadran .str-chat__textarea__textarea::placeholder,
              .chat-wrapper-lecadran .str-chat__input-flat textarea::placeholder {
                color: rgba(16, 35, 71, 0.52) !important;
              }

              .chat-wrapper-lecadran .str-chat__send-button {
                color: #0d1b3e !important;
              }

              .chat-wrapper-lecadran .str-chat__send-button svg,
              .chat-wrapper-lecadran .str-chat__send-button path {
                fill: currentColor !important;
              }

              .chat-wrapper-lecadran .str-chat__message-team,
              .chat-wrapper-lecadran .str-chat__message-simple {
                background: transparent !important;
              }
            `,
          }}
        />
      </div>
    </>
  )
}
