'use client'

import Image from 'next/image'
import { useEffect, useRef, useState } from 'react'
import { useSession } from 'next-auth/react'
import { StreamChat, Channel as StreamChannel } from 'stream-chat'
import { Chat, Channel, Window, MessageList, MessageInput } from 'stream-chat-react'
import { Bot, Headset, MessageCircle, X, Lightbulb, MessageSquare } from 'lucide-react'
import { toast } from 'react-hot-toast'
import { cn } from '@/lib/utils'
import AssistantConversationPanel from '@/components/assistant/AssistantConversationPanel'
import { useStoreAssistantConversation } from '@/hooks/useStoreAssistantConversation'

const apiKey = process.env.NEXT_PUBLIC_STREAM_API_KEY || ''

type ActiveView = 'assistant' | 'support'

export default function StreamChatWidget() {
  const [client, setClient] = useState<StreamChat | null>(null)
  const [channel, setChannel] = useState<StreamChannel | null>(null)
  const [isOpen, setIsOpen] = useState(false)
  const [isInitializing, setIsInitializing] = useState(false)
  const [supportError, setSupportError] = useState<string | null>(null)
  const [unreadCount, setUnreadCount] = useState(0)
  const [activeView, setActiveView] = useState<ActiveView>('support')
  const [showSuggestion, setShowSuggestion] = useState(true)
  const [showTooltip, setShowTooltip] = useState(true)

  const { data: session } = useSession()
  const assistantConversation = useStoreAssistantConversation()

  const isOpenRef = useRef(isOpen)
  const activeViewRef = useRef<ActiveView>(activeView)

  useEffect(() => {
    isOpenRef.current = isOpen
  }, [isOpen])

  useEffect(() => {
    activeViewRef.current = activeView
  }, [activeView])

  // Le tooltip s'écrit puis "part" (disparaît) au bout pour ne pas déranger (8s max garanti)
  useEffect(() => {
    const timer = setTimeout(() => setShowTooltip(false), 7500)
    return () => clearTimeout(timer)
  }, [])

  useEffect(() => {
    if (client || isInitializing) return

    if (!apiKey) {
      setSupportError("La cle API Stream (NEXT_PUBLIC_STREAM_API_KEY) n'est pas definie.")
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

    let chatClient: StreamChat | null = null
    let supportChannel: StreamChannel | null = null
    let handleNewMessage: ((event: any) => void) | null = null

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
        chatClient = StreamChat.getInstance(apiKey)

        await chatClient.connectUser(
          {
            id: authData.userId,
            name: authData.name,
            image: session?.user?.image || undefined,
          },
          authData.token
        )

        const channelId = `support-${authData.userId}`
        supportChannel = chatClient.channel('messaging', channelId, {
          name: 'Le Cadran',
          members: [authData.userId],
        } as Record<string, unknown>)

        await supportChannel.watch()

        setClient(chatClient)
        setChannel(supportChannel)
        setUnreadCount(supportChannel.state.unreadCount)
        setSupportError(null)

        handleNewMessage = (event: any) => {
          if (event.message?.user?.id === authData.userId) return

          if (!isOpenRef.current || activeViewRef.current !== 'support') {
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
        setSupportError('Impossible de se connecter au serveur de chat.')
      } finally {
        setIsInitializing(false)
      }
    }

    void initChat()

    return () => {
      if (supportChannel && handleNewMessage) {
        supportChannel.off('message.new', handleNewMessage)
      }
    }
  }, [client, isInitializing, session])

  useEffect(() => {
    if (isOpen && activeView === 'support' && channel && unreadCount > 0) {
      void channel.markRead()
      setUnreadCount(0)
    }
  }, [activeView, channel, isOpen, unreadCount])

  useEffect(() => {
    const handleOpen = () => {
      setActiveView('support')
      setIsOpen(true)
    }

    window.addEventListener('open-support-chat', handleOpen)
    return () => window.removeEventListener('open-support-chat', handleOpen)
  }, [])

  useEffect(() => {
    const handleOpenAssistant = () => {
      setActiveView('assistant')
      setIsOpen(true)
    }

    window.addEventListener('open-assistant-chat', handleOpenAssistant)
    return () => window.removeEventListener('open-assistant-chat', handleOpenAssistant)
  }, [])

  return (
    <>
      {!isOpen && (
        <div className="fixed bottom-20 right-4 z-[60] flex items-center gap-3 sm:bottom-6 sm:right-6">
          {/* Bulle d'attention */}
          {showTooltip && (
            <div className="relative animate-bounce">
              <div className="relative rounded-2xl bg-white px-4 py-3 text-xs font-bold text-[#0d1b3e] shadow-[0_8px_30px_rgb(0,0,0,0.16)] border border-[#0f8f85]/20 flex items-center gap-2">
                <MessageSquare size={14} className="shrink-0 text-[#0f8f85]" />
                <TypewriterText text="Causer avec un conseiller" />
                <div className="absolute right-[-5px] top-1/2 -translate-y-1/2 rotate-45 h-3 w-3 bg-white border-r border-t border-[#0f8f85]/20" />
              </div>
              <button
                onClick={() => setShowTooltip(false)}
                className="absolute -top-2 -right-2 flex h-5 w-5 items-center justify-center rounded-full bg-white border border-slate-200 text-[#637089] hover:text-[#0d1b3e] hover:bg-slate-100 shadow-sm transition-colors z-10"
                aria-label="Fermer ce message"
              >
                <X size={10} />
              </button>
            </div>
          )}

          <button
            onClick={() => setIsOpen(true)}
            className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full border-2 border-[#16a398] bg-[#0f8f85] text-white shadow-2xl transition-all duration-300 hover:scale-105 active:scale-95"
            aria-label="Ouvrir la messagerie Le Cadran"
          >
            <MessageCircle size={24} />

            {unreadCount > 0 && (
              <span className="absolute -top-1 -right-1 flex h-6 w-6 items-center justify-center rounded-full bg-red-500 text-[10px] font-bold text-white shadow-lg animate-in zoom-in duration-300">
                {unreadCount > 9 ? '9+' : unreadCount}
              </span>
            )}
          </button>
        </div>
      )}

      <div
        className={cn(
          'fixed bottom-0 left-0 z-[55] h-[85vh] w-full overflow-hidden rounded-t-[18px] border border-[#d9e2f1] bg-[#fcfdff] shadow-2xl transition-transform duration-300 sm:bottom-8 sm:left-auto sm:right-6 sm:h-[min(640px,calc(100vh-5rem))] sm:w-[410px] sm:rounded-xl',
          isOpen ? 'translate-y-0 opacity-100' : 'pointer-events-none translate-y-full opacity-0'
        )}
      >
        <div className="flex h-full flex-col overflow-hidden bg-[#f9fbff]">
          <div className="border-b border-[#18305f] bg-[#0d1b3e] px-4 py-3 text-white">
            <div className="flex items-center gap-3">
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
                <p className="text-xs text-white/65">
                  {activeView === 'assistant' ? 'Assistant IA' : 'Service client'}
                </p>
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

            <div className="mt-3 grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setActiveView('assistant')}
                className={cn(
                  'inline-flex items-center justify-center gap-2 rounded-full px-3 py-2 text-xs font-semibold transition',
                  activeView === 'assistant'
                    ? 'bg-white text-[#0d1b3e]'
                    : 'border border-white/10 bg-white/8 text-white/80 hover:bg-white/12'
                )}
              >
                <Bot size={14} />
                Assistant
              </button>

              <button
                type="button"
                onClick={() => setActiveView('support')}
                className={cn(
                  'relative inline-flex items-center justify-center gap-2 rounded-full px-3 py-2 text-xs font-semibold transition',
                  activeView === 'support'
                    ? 'bg-white text-[#0d1b3e]'
                    : 'border border-white/10 bg-white/8 text-white/80 hover:bg-white/12'
                )}
              >
                <Headset size={14} />
                Conseiller
                {activeView !== 'support' && unreadCount > 0 ? (
                  <span className="inline-flex min-w-[18px] items-center justify-center rounded-full bg-[#24d5d1] px-1.5 py-0.5 text-[10px] font-bold text-[#0d1b3e]">
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </span>
                ) : null}
              </button>
            </div>
          </div>

          <div className="min-h-0 flex-1">
            {activeView === 'assistant' ? (
              <div className="flex h-full flex-col items-center justify-center p-6 text-center">
                <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-[#e2e8f0]/60 text-[#64748b]">
                  <Bot size={28} />
                </div>
                <h3 className="text-sm font-bold text-[#0d1b3e]">Assistant IA en cours d'entraînement</h3>
                <p className="mt-2 text-xs leading-relaxed text-[#637089] max-w-[240px] mx-auto">
                  Notre intelligence artificielle apprend actuellement le catalogue complet pour mieux vous guider.
                </p>
                <button
                  onClick={() => setActiveView('support')}
                  className="mt-6 inline-flex items-center gap-2 rounded-full bg-[#0d1b3e] px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-[#1a2b5e]"
                >
                  <Headset size={14} />
                  Parler à un conseiller
                </button>
              </div>
            ) : null}

            {activeView === 'support' && !client && !supportError ? (
              <div className="flex h-full flex-col items-center justify-center space-y-4 p-6">
                <div className="h-10 w-10 animate-spin rounded-full border-4 border-[#0f8f85]/30 border-t-[#0f8f85]" />
                <p className="text-xs font-bold uppercase tracking-widest text-[#0d1b3e]">
                  Connexion au conseiller...
                </p>
              </div>
            ) : null}

            {activeView === 'support' && supportError ? (
              <div className="flex h-full flex-col items-center justify-center p-6 text-center">
                <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-red-100 text-red-500">
                  <X size={24} />
                </div>
                <p className="text-sm font-bold text-[#0d1b3e]">{supportError}</p>
                <p className="mt-2 text-xs text-[#637089]">
                  Notre equipe est temporairement indisponible via ce canal.
                </p>
              </div>
            ) : null}

            {activeView === 'support' && client && channel ? (
              <div className="chat-wrapper-lecadran h-full w-full">
                <Chat client={client} theme="messaging light">
                  <Channel channel={channel}>
                    <Window>
                      <div className="flex h-full flex-col overflow-hidden bg-[#f8fbff]">
                        <div className="min-h-0 flex-1 overflow-hidden">
                          <div className="h-full">
                            <MessageList />
                          </div>
                        </div>

                        {showSuggestion && (
                          <div className="px-4 pb-3 pt-1 relative animate-in fade-in slide-in-from-bottom-2 duration-300">
                            <button
                              onClick={(e) => {
                                e.preventDefault();
                                channel.sendMessage({ text: 'Bonjour, je voudrais savoir comment passer une commande.' })
                                setShowSuggestion(false)
                              }}
                              className="w-full text-left flex items-center pr-10 gap-2 bg-[#f1fcfa] hover:bg-[#e0f1ef] text-[#0f8f85] text-xs font-bold px-4 py-3 rounded-2xl border border-[#0f8f85]/15 shadow-sm transition-colors"
                            >
                              <div className="bg-white rounded-full p-1.5 text-[#0f8f85] shadow-sm flex items-center justify-center">
                                <Lightbulb size={12} />
                              </div>
                              Comment passer une commande ?
                            </button>
                            <button
                              onClick={() => setShowSuggestion(false)}
                              className="absolute right-7 top-[18px] p-0.5 text-[#0f8f85]/50 hover:text-[#0f8f85] transition-colors"
                              aria-label="Fermer la suggestion"
                            >
                              <X size={14} />
                            </button>
                          </div>
                        )}

                        <MessageInput focus />
                      </div>
                    </Window>
                  </Channel>
                </Chat>
              </div>
            ) : null}
          </div>
        </div>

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
                background: #f8fbff !important;
              }

              .chat-wrapper-lecadran .str-chat__avatar {
                display: none !important;
              }

              .chat-wrapper-lecadran .str-chat__date-separator {
                color: rgba(16, 35, 71, 0.56) !important;
              }

              .chat-wrapper-lecadran .str-chat__input-flat-wrapper {
                border-top: 1px solid rgba(13, 27, 62, 0.08) !important;
                background: #fbfdff !important;
                padding: 12px 14px 14px !important;
              }

              .chat-wrapper-lecadran .str-chat__input-flat {
                background: #f1f4f9 !important;
                border: none !important;
                border-radius: 16px !important;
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
            `,
          }}
        />
      </div>
    </>
  )
}

function TypewriterText({ text }: { text: string }) {
  const [displayedText, setDisplayedText] = useState('')
  const [isDone, setIsDone] = useState(false)

  useEffect(() => {
    let index = 0;
    const timer = setInterval(() => {
      index++;
      setDisplayedText(text.slice(0, index));
      if (index >= text.length) {
        clearInterval(timer);
        setIsDone(true)
      }
    }, 20); // Vitesse de frappe super rapide
    return () => clearInterval(timer);
  }, [text]);

  return (
    <span className="inline-block min-w-[155px]">
      {displayedText}
      {!isDone && <span className="animate-pulse text-[#0f8f85] ml-[2px]">|</span>}
    </span>
  )
}
