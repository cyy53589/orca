import { createContext } from 'react'

export type MobileNativeChatUserEdit = {
  editingId: string | null
  draft: string
  sending: boolean
  begin: (itemId: string, text: string) => void
  setDraft: (text: string) => void
  cancel: () => void
  submit: () => void
}

export const MobileNativeChatUserEditContext = createContext<MobileNativeChatUserEdit | null>(null)
