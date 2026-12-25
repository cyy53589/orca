import { useMemo, type RefObject } from 'react'
import type { NativeChatComposerHandle } from '../../composer/native-chat-composer-types'
import type { NativeChatRewindSurface } from './use-native-chat-rewind-host'

/** Let an in-place re-edit send the rewound draft through the pane composer. */
export function useNativeChatRewindResendSurface(
  surface: NativeChatRewindSurface | undefined,
  composerRef?: RefObject<NativeChatComposerHandle | null>
): NativeChatRewindSurface | undefined {
  return useMemo(
    () =>
      surface && composerRef
        ? { ...surface, submitReturned: () => composerRef.current?.submit?.() }
        : surface,
    [surface, composerRef]
  )
}
