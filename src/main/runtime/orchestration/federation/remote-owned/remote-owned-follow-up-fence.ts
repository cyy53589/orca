import type { OrcaRuntimeService } from '../../../orca-runtime'
import type { RpcContext } from '../../../rpc/core'
import { isDispatchMutationMessageType } from '../../../../../shared/rpc-contract/orchestration/orchestration-params'
import {
  sessionCallerOf,
  type OrchestrationCoordinatorKey
} from '../../addressing/orchestration-caller-identity'
import { resolveDeclaredCallerParty } from '../../addressing/orchestration-party'
import {
  getRemoteDispatch,
  isRemoteDispatchTerminal
} from '../../db/remote-owned/remote-dispatch-records'
import type { RemoteRunLinkRow } from '../../db/remote-owned/remote-run-links'
import { OrchestrationError } from '../../orchestration-error'

const NO_EFFECTS = { effectsApplied: false } as const

/** Only the chat that coordinates the Run may continue its finished remote worker. */
export function refuseRemoteFollowUpFromAnotherChat(
  runtime: Pick<OrcaRuntimeService, 'getOrchestrationDb' | 'getTerminalPaneKey'>,
  ctx: Pick<RpcContext, 'orchestrationCaller' | 'orchestrationCompatibilityEvidence'>,
  method: string,
  link: RemoteRunLinkRow,
  dispatchId: string | undefined,
  values: Record<string, unknown>
): void {
  if (method !== 'orchestration.send' || !dispatchId || values.to !== `dispatch:${dispatchId}`) {
    return
  }
  const type = typeof values.type === 'string' ? values.type : undefined
  if (isDispatchMutationMessageType(type)) {
    return
  }
  const db = runtime.getOrchestrationDb()
  const record = getRemoteDispatch(db, dispatchId)
  if (!record || !isRemoteDispatchTerminal(record)) {
    return
  }
  const caller = remoteFollowUpCaller(runtime, ctx, values)
  if (caller && db.getCoordinatedRun(caller, link.run_id)) {
    return
  }
  const server = link.server_name ?? link.environment_id
  throw new OrchestrationError(
    'consumer_fenced',
    `Dispatch ${dispatchId} finished in Run ${link.run_id}, and only the chat coordinating that Run can continue it. This chat does not. Nothing was sent. Start a new worker in this chat with \`orchestration worker-start --on ${server}\`.`,
    NO_EFFECTS
  )
}

function remoteFollowUpCaller(
  runtime: Pick<OrcaRuntimeService, 'getOrchestrationDb' | 'getTerminalPaneKey'>,
  ctx: Pick<RpcContext, 'orchestrationCaller' | 'orchestrationCompatibilityEvidence'>,
  values: Record<string, unknown>
): OrchestrationCoordinatorKey | undefined {
  const session = sessionCallerOf(ctx.orchestrationCaller)
  if (session) {
    return session
  }
  const from = typeof values.from === 'string' ? values.from : undefined
  if (!from) {
    return undefined
  }
  const party = resolveDeclaredCallerParty(from, runtime.getOrchestrationDb())
  return {
    terminalHandle: party.terminalHandle,
    paneKey:
      ctx.orchestrationCompatibilityEvidence?.paneKey ??
      party.paneKey ??
      runtime.getTerminalPaneKey(from),
    orcaSessionId: party.orcaSessionId
  }
}
