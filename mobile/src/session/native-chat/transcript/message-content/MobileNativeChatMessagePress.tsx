import { useContext, type ComponentProps, type ReactNode } from 'react'
import type { View } from 'react-native'
import type { NativeChatMessage } from '../../../../../../src/shared/native-chat/native-chat-types'
import { deriveNativeChatRowContent } from '../../../../../../src/shared/native-chat/transcript/row-content/native-chat-row-content'
import { MobileNativeChatRewindContext } from '../message-actions/mobile-native-chat-rewind-context'
import { MobileNativeChatUserEditContext } from '../message-actions/mobile-native-chat-user-edit'
import { MobileNativeChatLongPressContent } from './MobileNativeChatLongPressContent'

export function MobileNativeChatMessagePress({
  message,
  isUser,
  rewindable,
  onLongPress,
  around,
  style,
  children
}: {
  message: NativeChatMessage
  isUser: boolean
  rewindable?: true
  onLongPress?: () => void
  around?: (bubble: React.JSX.Element) => React.JSX.Element
  style: ComponentProps<typeof View>['style']
  children: ReactNode
}): React.JSX.Element {
  const userEdit = useContext(MobileNativeChatUserEditContext)
  const rewind = useContext(MobileNativeChatRewindContext)
  const canReedit =
    isUser &&
    rewindable &&
    userEdit &&
    rewind &&
    !rewind.disabledReason &&
    rewind.eligibleItemIds.has(message.id)
  return (
    <MobileNativeChatLongPressContent
      onLongPress={onLongPress}
      onDoublePress={
        canReedit
          ? () => userEdit.begin(message.id, deriveNativeChatRowContent(message.blocks).markdown)
          : undefined
      }
      around={around}
      style={style}
    >
      {children}
    </MobileNativeChatLongPressContent>
  )
}
