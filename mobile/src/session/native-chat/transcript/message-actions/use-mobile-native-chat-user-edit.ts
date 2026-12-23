import { useCallback, useMemo, useState } from 'react'
import { Alert } from 'react-native'
import { replaceReturnedDraftText } from '../../../../../../src/shared/native-chat/input/drafts/returned-draft-text'
import {
  readMobileNativeChatDraftText,
  setMobileNativeChatDraftText
} from '../../composer/drafts/mobile-native-chat-draft-store'
import { translate } from '../../../../i18n/mobile-i18n'
import type { AgentSessionRewindSurface } from '../../../../../../src/shared/agent-session/lifecycle/rewind/agent-session-rewind-request'
import type { MobileNativeChatUserEdit } from './mobile-native-chat-user-edit'

type RewindOutcome = { handedBack: boolean; sendReady: boolean }

export function useMobileNativeChatUserEdit({
  rewind,
  composerScopeKey,
  requestRewind,
  onSend
}: {
  rewind?: AgentSessionRewindSurface
  composerScopeKey?: string | null
  requestRewind: (itemId: string) => Promise<RewindOutcome>
  onSend?: (text: string) => Promise<boolean>
}): MobileNativeChatUserEdit | null {
  const [editing, setEditing] = useState<{ id: string; original: string } | null>(null)
  const [draft, setDraft] = useState('')
  const [sending, setSending] = useState(false)

  const begin = useCallback((itemId: string, text: string) => {
    if (!text.trim()) {
      return
    }
    setEditing({ id: itemId, original: text })
    setDraft(text)
  }, [])

  const cancel = useCallback(() => {
    if (!sending) {
      setEditing(null)
    }
  }, [sending])

  const submit = useCallback(() => {
    if (!editing || sending) {
      return
    }
    const edited = draft.trim()
    if (edited === '') {
      Alert.alert(translate('chat.reedit.empty', 'Write a message to resend.'))
      return
    }
    const scope = composerScopeKey
    const before = scope ? readMobileNativeChatDraftText(scope) : ''
    setSending(true)
    void requestRewind(editing.id)
      .then(async (outcome) => {
        if (!outcome.handedBack) {
          return
        }
        if (scope) {
          const after = readMobileNativeChatDraftText(scope)
          const next = replaceReturnedDraftText(before, after, editing.original, draft)
          setMobileNativeChatDraftText(scope, next)
        }
        setEditing(null)
        if (outcome.sendReady && onSend) {
          await onSend(scope ? readMobileNativeChatDraftText(scope) : draft)
        }
      })
      .finally(() => setSending(false))
  }, [composerScopeKey, draft, editing, onSend, requestRewind, rewind, sending])

  return useMemo(() => {
    if (!rewind || !onSend) {
      return null
    }
    return {
      editingId: editing?.id ?? null,
      draft,
      sending,
      begin,
      setDraft,
      cancel,
      submit
    }
  }, [begin, cancel, draft, editing?.id, onSend, rewind, sending, submit])
}
