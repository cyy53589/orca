import { useEffect, useRef } from 'react'
import { Textarea } from '@/components/ui/textarea'
import { useTranslate } from '@/i18n/use-translate'
import { useNativeChatRewindConfirm } from '../../slack-mirror/native-chat-slack-mirror'
import type { ConfirmationDialogContextValue } from '@/components/dismiss/confirmation/confirmation-dialog-context'

export function NativeChatUserMessageEditor({
  value,
  disabled,
  onChange,
  onCancel,
  onSubmit
}: {
  value: string
  disabled: boolean
  onChange: (value: string) => void
  onCancel: () => void
  onSubmit: (confirm: ConfirmationDialogContextValue) => void
}): React.JSX.Element {
  const confirm = useNativeChatRewindConfirm()
  const t = useTranslate()
  const field = useRef<HTMLTextAreaElement>(null)
  useEffect(() => {
    const input = field.current
    if (!input) {
      return
    }
    input.focus()
    input.setSelectionRange(input.value.length, input.value.length)
  }, [])
  return (
    <div className="flex min-w-0 flex-col gap-1">
      <Textarea
        ref={field}
        value={value}
        disabled={disabled}
        aria-label={t('components.native-chat.reedit.label', 'Edit message')}
        rows={Math.min(12, Math.max(2, value.split('\n').length))}
        onChange={(event) => onChange(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === 'Escape') {
            event.preventDefault()
            onCancel()
            return
          }
          if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
            event.preventDefault()
            onSubmit(confirm)
          }
        }}
      />
      <p className="text-xs text-chat-foreground-faint">
        {t('components.native-chat.reedit.hint', 'Enter to resend · Esc to cancel')}
      </p>
    </div>
  )
}
