import { nativeChatRewindOffered } from '../../../native-chat/transcript/turns/native-chat-rewind-eligibility'
import { agentSessionRewindReasonNotice } from './agent-session-rewind-request-types'
import type {
  AgentSessionRewindInput,
  AgentSessionRewindNotice
} from './agent-session-rewind-request-types'

/** What guards, waits and every "does this chat still show" check go by. */
export function conversationOf(input: AgentSessionRewindInput): string {
  return input.conversationKey ?? input.sessionId
}

export function blockedNotice(input: AgentSessionRewindInput): AgentSessionRewindNotice | null {
  if (input.hostBlockedReason) {
    return agentSessionRewindReasonNotice(input.hostBlockedReason)
  }
  if (input.support?.supported === false && !nativeChatRewindOffered(input.support)) {
    return agentSessionRewindReasonNotice(input.support.reason)
  }
  const { state } = input
  if (!input.support || !state.epoch || state.fence === null || state.status !== 'ready') {
    return 'unavailable'
  }
  return input.blocked ? 'busy' : null
}

/** Whether the message went back; read from the state the user confirmed against. */
export function returnTargetToComposer(input: AgentSessionRewindInput, itemId: string): boolean {
  const target = input.state.items.find((item) => item.itemId === itemId)
  if (!input.returnToComposer || target?.body.kind !== 'message') {
    return false
  }
  input.returnToComposer(itemId, target.body)
  return true
}
