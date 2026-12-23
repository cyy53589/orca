import { useState } from 'react'
import { toast } from 'sonner'
import type { ConfirmationDialogContextValue } from '@/components/dismiss/confirmation/confirmation-dialog-context'
import { useTranslate } from '@/i18n/use-translate'
import { promptTextContent } from '../../composer/editor/native-chat-prompt-document-text'
import {
  readNativeChatComposerDraft,
  updateNativeChatComposerDraft
} from '../../drafts/native-chat-composer-draft-store'
import type { NativeChatRewindSurface } from '../actions/use-native-chat-rewind-host'
import { replaceReturnedDraftText } from '../../../../../../shared/native-chat/input/drafts/returned-draft-text'

export function useNativeChatUserMessageReedit(
  markdown: string,
  rewind: NativeChatRewindSurface | undefined,
  itemId: string
) {
  const t = useTranslate()
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState(markdown)
  const [sending, setSending] = useState(false)
  const canEdit = Boolean(
    rewind &&
    markdown &&
    !rewind.disabledReason &&
    (!rewind.eligibleItemIds || rewind.eligibleItemIds.has(itemId))
  )

  const begin = () => {
    if (!canEdit) {
      return
    }
    window.getSelection()?.removeAllRanges()
    setDraft(markdown)
    setEditing(true)
  }

  const cancel = () => {
    if (!sending) {
      setEditing(false)
    }
  }

  const submit = async (confirm: ConfirmationDialogContextValue) => {
    const edited = draft.trim()
    if (!rewind || sending) {
      return
    }
    if (edited === '') {
      toast.error(t('components.native-chat.reedit.empty', 'Write a message to resend.'))
      return
    }
    const scope = rewind.composerScopeKey
    const before = scope ? readNativeChatComposerDraft(scope).text : ''
    setSending(true)
    try {
      const outcome = await rewind.request(itemId, confirm)
      if (!outcome.handedBack) {
        return
      }
      if (scope) {
        const after = readNativeChatComposerDraft(scope).text
        const next = replaceReturnedDraftText(before, after, markdown, draft)
        updateNativeChatComposerDraft(
          scope,
          { text: next, document: promptTextContent(next), skillOrigin: undefined },
          'immediate'
        )
      }
      setEditing(false)
      if (outcome.sendReady) {
        rewind.submitReturned?.()
      }
    } finally {
      setSending(false)
    }
  }

  return { editing, draft, sending, canEdit, begin, cancel, setDraft, submit }
}
