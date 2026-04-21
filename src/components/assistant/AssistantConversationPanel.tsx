'use client'

import Loading01MotionIcon from '@/components/lottie/Loading01MotionIcon'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import type { ReactNode } from 'react'
import { ArrowUpRight, MessageCircle, SendHorizontal } from 'lucide-react'
import type { AssistantAction } from '@/lib/assistant/types'
import type { StoreAssistantConversationState } from '@/hooks/useStoreAssistantConversation'

type AssistantConversationPanelProps = {
  conversation: StoreAssistantConversationState
  onSupportOpen: () => void
  compact?: boolean
  showFooterLinks?: boolean
}

const BULLET_PATTERN = /^\s*[*-]\s+(.+)$/
const ORDERED_PATTERN = /^\s*(\d+)\.\s+(.+)$/
const INLINE_FORMAT_PATTERN = /(\*\*([^*]+)\*\*|_([^_]+)_)/g

function renderInlineFormatting(text: string, keyPrefix: string): ReactNode[] {
  const nodes: ReactNode[] = []
  let cursor = 0
  let match: RegExpExecArray | null = null

  while ((match = INLINE_FORMAT_PATTERN.exec(text)) !== null) {
    const matchedText = match[0]
    const fullIndex = match.index

    if (fullIndex > cursor) {
      nodes.push(text.slice(cursor, fullIndex))
    }

    if (matchedText.startsWith('**')) {
      nodes.push(
        <strong key={`${keyPrefix}-b-${fullIndex}`} className="font-semibold">
          {match[2]}
        </strong>
      )
    } else {
      nodes.push(
        <em key={`${keyPrefix}-i-${fullIndex}`} className="italic">
          {match[3]}
        </em>
      )
    }

    cursor = fullIndex + matchedText.length
  }

  if (cursor < text.length) {
    nodes.push(text.slice(cursor))
  }

  return nodes
}

function renderFormattedAssistantMessage(content: string) {
  const lines = content.split('\n')
  const blocks: ReactNode[] = []
  let index = 0

  while (index < lines.length) {
    const currentLine = lines[index].trim()

    if (!currentLine) {
      index += 1
      continue
    }

    if (BULLET_PATTERN.test(currentLine)) {
      const items: string[] = []

      while (index < lines.length) {
        const bulletMatch = lines[index].trim().match(BULLET_PATTERN)
        if (!bulletMatch) break
        items.push(bulletMatch[1])
        index += 1
      }

      blocks.push(
        <ul key={`ul-${index}`} className="list-disc space-y-1 pl-5">
          {items.map((item, itemIndex) => (
            <li key={`ul-item-${index}-${itemIndex}`} className="leading-6">
              {renderInlineFormatting(item, `ul-${index}-${itemIndex}`)}
            </li>
          ))}
        </ul>
      )
      continue
    }

    if (ORDERED_PATTERN.test(currentLine)) {
      const items: string[] = []

      while (index < lines.length) {
        const orderedMatch = lines[index].trim().match(ORDERED_PATTERN)
        if (!orderedMatch) break
        items.push(orderedMatch[2])
        index += 1
      }

      blocks.push(
        <ol key={`ol-${index}`} className="list-decimal space-y-1 pl-5">
          {items.map((item, itemIndex) => (
            <li key={`ol-item-${index}-${itemIndex}`} className="leading-6">
              {renderInlineFormatting(item, `ol-${index}-${itemIndex}`)}
            </li>
          ))}
        </ol>
      )
      continue
    }

    const paragraphLines: string[] = []

    while (index < lines.length) {
      const line = lines[index].trim()
      if (!line || BULLET_PATTERN.test(line) || ORDERED_PATTERN.test(line)) break
      paragraphLines.push(line)
      index += 1
    }

    const paragraph = paragraphLines.join(' ')
    blocks.push(
      <p key={`p-${index}`} className="leading-6">
        {renderInlineFormatting(paragraph, `p-${index}`)}
      </p>
    )
  }

  return <div className="space-y-2.5">{blocks}</div>
}

function renderAction(
  action: AssistantAction,
  onSupportOpen: () => void,
  key: string
) {
  if (action.type === 'support') {
    return (
      <button
        key={key}
        type="button"
        onClick={onSupportOpen}
        className="inline-flex items-center gap-2 rounded-full border border-[#0f8f85]/20 bg-[#e9fffd] px-3 py-2 text-xs font-semibold text-[#0d1b3e] transition hover:border-[#0f8f85]/40 hover:bg-[#d9fbf7]"
      >
        <MessageCircle size={14} />
        {action.label}
      </button>
    )
  }

  return (
    <Link
      key={key}
      href={action.href}
      className="inline-flex items-center gap-2 rounded-full border border-[#c9d5e7] bg-white px-3 py-2 text-xs font-semibold text-[#0d1b3e] transition hover:border-[#0f8f85]/30 hover:text-[#0f8f85]"
    >
      {action.label}
      <ArrowUpRight size={14} />
    </Link>
  )
}

export default function AssistantConversationPanel({
  conversation,
  onSupportOpen,
  compact = false,
  showFooterLinks = true,
}: AssistantConversationPanelProps) {
  const router = useRouter()
  const {
    input,
    setInput,
    isLoading,
    messages,
    canSend,
    quickActions,
    sendPrompt,
  } = conversation

  return (
    <div className={`flex h-full flex-col ${compact ? 'bg-[#f9fbff]' : ''}`}>
      <div className={compact ? 'border-b border-[#e7edf7] px-3 py-3' : 'border-b border-[#e7edf7] px-5 py-5 sm:px-6'}>
        <div className={`flex ${compact ? 'gap-2 overflow-x-auto pb-1' : 'flex-wrap gap-3'}`}>
          {quickActions.map((item) => {
            const Icon = item.icon
            return (
              <button
                key={item.label}
                type="button"
                onClick={() => void sendPrompt(item.prompt)}
                className={`inline-flex items-center gap-2 rounded-full border border-[#d7e3ef] bg-[#f8fbff] text-sm font-semibold text-[#0d1b3e] transition hover:border-[#0f8f85]/30 hover:bg-[#effcfb] hover:text-[#0f8f85] ${
                  compact ? 'shrink-0 px-3 py-2 text-xs' : 'px-4 py-2.5'
                }`}
              >
                <Icon size={compact ? 14 : 16} />
                {item.label}
              </button>
            )
          })}
        </div>
      </div>

      <div className={`flex-1 space-y-3 overflow-y-auto ${compact ? 'px-3 py-4' : 'px-5 py-5 sm:px-6'}`}>
        {messages.map((message) => (
          <div
            key={message.id}
            className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}
          >
            <div
              className={`px-4 py-3 ${
                compact ? 'max-w-[92%]' : 'max-w-[90%] sm:max-w-[78%]'
              } ${
                message.role === 'user'
                  ? 'rounded-[18px] rounded-br-[10px] bg-[#122147] text-white'
                  : 'rounded-[18px] rounded-bl-[10px] bg-[#f1f4f9] text-[#102347]'
              }`}
            >
              {message.role === 'assistant' ? (
                <div className="text-sm">{renderFormattedAssistantMessage(message.content)}</div>
              ) : (
                <p className="whitespace-pre-wrap text-sm leading-6">{message.content}</p>
              )}
              {message.actions && message.actions.length > 0 ? (
                <div className="mt-3 flex flex-wrap gap-2">
                  {message.actions.map((action, index) =>
                    renderAction(action, onSupportOpen, `${message.id}-${index}`)
                  )}
                </div>
              ) : null}
            </div>
          </div>
        ))}

        {isLoading ? (
          <div className="flex justify-start">
            <div className="inline-flex items-center gap-2 rounded-[18px] rounded-bl-[10px] bg-[#f1f4f9] px-4 py-3 text-sm text-[#637089]">
              <Loading01MotionIcon active className="h-4 w-4 text-[#24bcb8]" size={16} />
              L assistant prepare sa reponse...
            </div>
          </div>
        ) : null}
      </div>

      <form
        onSubmit={(event) => {
          event.preventDefault()
          void sendPrompt(input)
        }}
        className={`border-t border-[#e7edf7] ${compact ? 'px-3 py-3' : 'px-5 py-4 sm:px-6'}`}
      >
        <div className="flex items-end gap-3">
          <textarea
            value={input}
            onChange={(event) => setInput(event.target.value)}
            placeholder="Demander à l'assisant IA"
            rows={1}
            className={`flex-1 resize-none overflow-y-hidden rounded-2xl border border-[#cfd7e3] bg-white px-4 py-2 text-sm text-[#102347] outline-none transition placeholder:text-[#8391ae] focus:border-[#aebbd0] focus:bg-white ${
              compact ? 'min-h-[38px]' : 'min-h-[42px]'
            }`}
          />
          <button
            type="submit"
            disabled={!canSend}
            className={`inline-flex shrink-0 items-center justify-center bg-transparent text-[#122147] transition hover:text-[#1a3268] disabled:cursor-not-allowed disabled:opacity-35 ${
              compact ? 'h-10 w-10' : 'h-11 w-11'
            }`}
            aria-label="Envoyer a l assistant"
          >
            <SendHorizontal size={compact ? 24 : 26} strokeWidth={2.5} />
          </button>
        </div>

        {showFooterLinks ? (
          <div className="mt-3 flex flex-wrap items-center gap-3 text-xs text-[#637089]">
            <button
              type="button"
              onClick={() => router.push('/shop/products')}
              className="font-semibold text-[#0f8f85] transition hover:text-[#0d1b3e]"
            >
              Voir le catalogue
            </button>
            <span>•</span>
            <button
              type="button"
              onClick={onSupportOpen}
              className="font-semibold text-[#0f8f85] transition hover:text-[#0d1b3e]"
            >
              Ouvrir le support humain
            </button>
          </div>
        ) : null}
      </form>
    </div>
  )
}
