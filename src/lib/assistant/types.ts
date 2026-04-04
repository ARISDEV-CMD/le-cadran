export type AssistantAction =
  | {
      type: 'link'
      label: string
      href: string
    }
  | {
      type: 'support'
      label: string
    }

export type AssistantClientMessage = {
  id: string
  role: 'user' | 'assistant'
  content: string
  actions?: AssistantAction[]
}
