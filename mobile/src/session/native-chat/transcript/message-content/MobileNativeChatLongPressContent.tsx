import { useRef, type ComponentProps, type ReactNode } from 'react'
import { Pressable, View } from 'react-native'

// Long-press opens the message's actions: on Android for every message, elsewhere for your own message
// (replies keep native inline selection there). Screen readers reach that menu through the message's own
// "More actions" button (MobileNativeChatMessageMeta), so this stays out of the accessibility tree.
export function MobileNativeChatLongPressContent({
  onLongPress,
  onDoublePress,
  style,
  around,
  children
}: {
  onLongPress?: () => void
  onDoublePress?: () => void
  style: ComponentProps<typeof View>['style']
  /** Draws beside the bubble, such as a failed post's red !. */
  around?: (bubble: React.JSX.Element) => React.JSX.Element
  children: ReactNode
}): React.JSX.Element {
  const lastPress = useRef(0)
  const bubble =
    onLongPress || onDoublePress ? (
      // Not one accessible element: screen readers keep reaching the text and controls inside, such as an
      // attached image's button.
      <Pressable
        onLongPress={onLongPress}
        onPress={
          onDoublePress
            ? () => {
                const now = Date.now()
                if (now - lastPress.current < 350) {
                  lastPress.current = 0
                  onDoublePress()
                  return
                }
                lastPress.current = now
              }
            : undefined
        }
        accessible={false}
        style={style}
      >
        {children}
      </Pressable>
    ) : (
      <View style={style}>{children}</View>
    )
  return around ? around(bubble) : bubble
}
