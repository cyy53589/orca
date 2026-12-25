import { useContext } from 'react'
import { Pressable, Text, TextInput, View } from 'react-native'
import { spacing, typography } from '../../../../theme/mobile-theme'
import { themedStyleSheet, useThemedStyles } from '../../../../theme/themed-styles'
import { useMobileColors } from '../../../../theme/use-mobile-color-scheme'
import { useMobileTranslation } from '../../../../i18n/use-mobile-translation'
import { MobileNativeChatUserEditContext } from '../message-actions/mobile-native-chat-user-edit'

export function MobileNativeChatUserMessageEditor(): React.JSX.Element | null {
  const edit = useContext(MobileNativeChatUserEditContext)
  const styles = useThemedStyles(stylesSheet)
  const colors = useMobileColors()
  const t = useMobileTranslation()
  if (!edit?.editingId) {
    return null
  }
  return (
    <View style={styles.box}>
      <TextInput
        value={edit.draft}
        onChangeText={edit.setDraft}
        editable={!edit.sending}
        multiline
        autoFocus
        accessibilityLabel={t('chat.reedit.label', 'Edit message')}
        placeholderTextColor={colors.textMuted}
        style={styles.input}
      />
      <View style={styles.actions}>
        <Pressable onPress={edit.cancel} disabled={edit.sending} accessibilityRole="button">
          <Text style={styles.cancel}>{t('common.cancel', 'Cancel')}</Text>
        </Pressable>
        <Pressable onPress={edit.submit} disabled={edit.sending} accessibilityRole="button">
          <Text style={styles.send}>{t('chat.reedit.resend', 'Resend')}</Text>
        </Pressable>
      </View>
    </View>
  )
}

const stylesSheet = themedStyleSheet((colors) => ({
  box: { gap: spacing.xs },
  input: {
    color: colors.chatForegroundStrong,
    fontSize: typography.bodySize,
    padding: 0
  },
  actions: { flexDirection: 'row', justifyContent: 'flex-end', gap: spacing.md },
  cancel: { color: colors.textMuted, fontSize: typography.metaSize },
  send: { color: colors.chatForegroundStrong, fontSize: typography.metaSize, fontWeight: '600' }
}))
