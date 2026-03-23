'use client'

type LiveOrderPayload = {
  orderId: string
  status?: string
  paymentStatus?: string
}

type LiveSupportPayload = {
  conversationId: string
}

type LiveUpdateMessage =
  | { type: 'order'; payload: LiveOrderPayload }
  | { type: 'support'; payload: LiveSupportPayload }

const LIVE_EVENT = 'lc:live-update'
const LIVE_CHANNEL = 'lc-live-updates'

let channel: BroadcastChannel | null = null

function getChannel() {
  if (typeof window === 'undefined' || typeof BroadcastChannel === 'undefined') return null
  if (!channel) {
    channel = new BroadcastChannel(LIVE_CHANNEL)
  }
  return channel
}

function dispatchLiveUpdate(message: LiveUpdateMessage) {
  if (typeof window === 'undefined') return

  window.dispatchEvent(new CustomEvent<LiveUpdateMessage>(LIVE_EVENT, { detail: message }))
  getChannel()?.postMessage(message)
}

export function emitOrderUpdated(payload: LiveOrderPayload) {
  dispatchLiveUpdate({ type: 'order', payload })
}

export function emitSupportUpdated(payload: LiveSupportPayload) {
  dispatchLiveUpdate({ type: 'support', payload })
}

export function subscribeToOrderUpdates(handler: (payload: LiveOrderPayload) => void) {
  if (typeof window === 'undefined') return () => {}

  const onWindowMessage = (event: Event) => {
    const detail = (event as CustomEvent<LiveUpdateMessage>).detail
    if (detail?.type === 'order') {
      handler(detail.payload)
    }
  }

  const currentChannel = getChannel()
  const onChannelMessage = (event: MessageEvent<LiveUpdateMessage>) => {
    if (event.data?.type === 'order') {
      handler(event.data.payload)
    }
  }

  window.addEventListener(LIVE_EVENT, onWindowMessage as EventListener)
  currentChannel?.addEventListener('message', onChannelMessage)

  return () => {
    window.removeEventListener(LIVE_EVENT, onWindowMessage as EventListener)
    currentChannel?.removeEventListener('message', onChannelMessage)
  }
}

export function subscribeToSupportUpdates(handler: (payload: LiveSupportPayload) => void) {
  if (typeof window === 'undefined') return () => {}

  const onWindowMessage = (event: Event) => {
    const detail = (event as CustomEvent<LiveUpdateMessage>).detail
    if (detail?.type === 'support') {
      handler(detail.payload)
    }
  }

  const currentChannel = getChannel()
  const onChannelMessage = (event: MessageEvent<LiveUpdateMessage>) => {
    if (event.data?.type === 'support') {
      handler(event.data.payload)
    }
  }

  window.addEventListener(LIVE_EVENT, onWindowMessage as EventListener)
  currentChannel?.addEventListener('message', onChannelMessage)

  return () => {
    window.removeEventListener(LIVE_EVENT, onWindowMessage as EventListener)
    currentChannel?.removeEventListener('message', onChannelMessage)
  }
}
