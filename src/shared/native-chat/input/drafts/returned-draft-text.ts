import { isLoneStructuredAgentSessionConversationCommand } from '../../../agent-session/view/structured-agent-session-composer'

/** Append returned text without replacing typed drafts or duplicating an existing suffix.
 * Replace lone /compact, /clear or /new commands: they were unsent, and trailing text would read as their arguments. */
export function appendReturnedDraftText(
  draft: string,
  text: string,
  options?: { preserveConversationCommands?: boolean }
): string {
  const returned = text.trimEnd()
  if (returned.trim() === '') {
    return draft
  }
  const kept = draft.trimEnd()
  if (
    kept === '' ||
    (!options?.preserveConversationCommands &&
      isLoneStructuredAgentSessionConversationCommand(kept))
  ) {
    return text
  }
  if (kept === returned || kept.endsWith(`\n\n${returned}`)) {
    return draft
  }
  return `${kept}\n\n${text}`
}

/** Put the edited words where rewind just returned the original message, keeping any earlier draft. */
export function replaceReturnedDraftText(
  before: string,
  after: string,
  returned: string,
  edited: string
): string {
  const kept = before.trimEnd()
  const replaces = kept === '' || isLoneStructuredAgentSessionConversationCommand(kept)
  if (after !== before) {
    return replaces ? edited : `${kept}\n\n${edited}`
  }
  // Rewind leaves the draft unchanged when it already ends with this message.
  if (appendReturnedDraftText(before, returned) !== before) {
    return after
  }
  const returnedTrim = returned.trimEnd()
  if (kept === returnedTrim) {
    return edited
  }
  if (kept.endsWith(`\n\n${returnedTrim}`)) {
    return `${kept.slice(0, kept.length - returnedTrim.length)}${edited}`
  }
  return after
}
