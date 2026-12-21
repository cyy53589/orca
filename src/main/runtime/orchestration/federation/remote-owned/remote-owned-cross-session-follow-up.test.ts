import { afterEach, expect, it, vi } from 'vitest'
import { formatOrcaSessionAddress } from '../../../../../shared/agent-session/identity/orca-session-address'
import { testOrcaSessionId } from '../../../../../shared/agent-session/identity/orca-session-address-test-fixture'
import { OrchestrationDb } from '../../db/orchestration-db'
import type { OrcaRuntimeService } from '../../../orca-runtime'
import { eraseRpcMethods, isStreamingMethod, type RpcContext } from '../../../rpc/core'
import { ORCHESTRATION_METHODS } from '../../../rpc/methods/orchestration/orchestration'
import type { OrchestrationWorkerServer } from '../environment-transport'
import { recordRemoteStart, reserveRemotePlacement } from '../../db/remote-owned/remote-placements'
import {
  recordRemoteDispatchState,
  getRemoteDispatch
} from '../../db/remote-owned/remote-dispatch-records'
import { importRemoteOwnedItem } from '../../db/remote-owned/remote-owned-import'
import { openRemoteRunLink, remoteServerPin } from '../../db/remote-owned/remote-run-links'
import { remoteWorkerShow } from './remote-owned-reads'
import { routeRemoteOwnedCall } from './remote-owned-route'

const SERVER: OrchestrationWorkerServer = {
  environmentId: 'env_anydev',
  name: 'anydev',
  peerFingerprint: 'fp_server',
  homePeerFingerprint: 'fp_home',
  pairingRevision: 1
}
const CHAT_A = testOrcaSessionId('clipboard-chat')
const CHAT_B = testOrcaSessionId('package-chat01')
const db = new OrchestrationDb(':memory:')
afterEach(() => db.close())

it('refuses a finished remote follow-up from another chat and keeps the old Run', async () => {
  const runA = db.createRun({
    objective: 'clipboard',
    coordinatorHandle: null,
    coordinatorPaneKey: null,
    coordinatorOrcaSessionId: CHAT_A
  })
  db.createRun({
    objective: 'package',
    coordinatorHandle: null,
    coordinatorPaneKey: null,
    coordinatorOrcaSessionId: CHAT_B
  })
  const link = openRemoteRunLink(db, runA.id, SERVER)
  reserveRemotePlacement(db, {
    link,
    taskId: 'task_clipboard01',
    requestKey: 'k',
    create: { spec: 'w' },
    creator: { kind: 'session', orcaSessionId: CHAT_A }
  })
  recordRemoteStart(db, {
    conversationId: link.conversation_id,
    taskId: 'task_clipboard01',
    dispatchId: 'ctx_remote000001',
    requestKey: 'k',
    peerRunId: 'run_peer'
  })
  recordRemoteDispatchState(db, 'ctx_remote000001', {
    status: 'completed',
    worker_state: 'succeeded',
    last_failure: null,
    agent: 'codex'
  })
  const callServer = vi.fn(async () => ({
    dispatchId: 'ctx_followup00001',
    taskId: 'task_followup0001'
  }))
  // oxlint-disable-next-line typescript/consistent-type-assertions -- SAFETY: the forward reads only these members.
  const runtime = {
    getOrchestrationDb: () => db,
    resolveOrchestrationWorkerServer: async () => SERVER,
    getRuntimeId: () => 'runtime_home',
    readMachineName: () => 'home',
    notifyMessageArrived: () => {},
    getTerminalPaneKey: () => null,
    getPeerServerAnswerStatus: () => undefined,
    callOrchestrationWorkerServer: callServer
  } as unknown as OrcaRuntimeService
  const method = eraseRpcMethods(ORCHESTRATION_METHODS).find(
    (candidate) => candidate.name === 'orchestration.send'
  )
  if (!method || isStreamingMethod(method)) {
    throw new Error('orchestration.send is a plain method')
  }
  const params = {
    from: formatOrcaSessionAddress(CHAT_B),
    to: 'dispatch:ctx_remote000001',
    subject: 'package',
    body: 'build it',
    type: 'dispatch'
  }
  const refused = await routeRemoteOwnedCall(
    runtime,
    method,
    { id: 'r-b', authToken: '', method: 'orchestration.send', params },
    method.params ? method.params.parse(params) : params,
    sessionCtx(runtime, CHAT_B)
  ).catch((error: unknown) => error)
  expect(refused).toMatchObject({ code: 'consumer_fenced', data: { effectsApplied: false } })
  expect(String(refused)).toContain('worker-start --on anydev')
  expect(callServer).not.toHaveBeenCalled()
  expect(db.getRun(runA.id)).toMatchObject({ coordinator_orca_session_id: CHAT_A })

  const own = { ...params, from: formatOrcaSessionAddress(CHAT_A) }
  await routeRemoteOwnedCall(
    runtime,
    method,
    { id: 'r-a', authToken: '', method: 'orchestration.send', params: own },
    method.params ? method.params.parse(own) : own,
    sessionCtx(runtime, CHAT_A)
  )
  expect(callServer).toHaveBeenCalledTimes(1)
  expect(getRemoteDispatch(db, 'ctx_followup00001')?.run_id).toBe(runA.id)

  db.unbindOtherRunsForCoordinator(
    { terminalHandle: null, paneKey: null, orcaSessionId: CHAT_A },
    'run_none'
  )
  const item = {
    conversationId: link.conversation_id,
    sequence: 1,
    messageId: 'msg_followupdone1',
    kind: 'worker_mail',
    payload: JSON.stringify({
      v: 1,
      id: 'msg_followupdone1',
      homeRunId: runA.id,
      peerRunId: 'run_peer',
      dispatchId: 'ctx_followup00001',
      taskId: 'task_followup0001',
      message: {
        from: 'structworker_codex',
        type: 'worker_done',
        subject: 'packaged',
        body: 'done',
        payload: JSON.stringify({
          taskId: 'task_followup0001',
          dispatchId: 'ctx_followup00001',
          outcome: 'succeeded'
        }),
        priority: 'normal',
        threadId: null,
        replyTo: null
      }
    })
  }
  importRemoteOwnedItem(db, remoteServerPin(SERVER), item)
  importRemoteOwnedItem(db, remoteServerPin(SERVER), item)
  const stored = db.getMessageById('msg_followupdone1')
  expect(stored).toMatchObject({
    to_handle: `run:${runA.id}`,
    read: 0,
    delivered_at: null
  })
  expect(
    db.db.prepare(`SELECT COUNT(*) AS n FROM messages WHERE id = 'msg_followupdone1'`).get()
  ).toEqual({ n: 1 })
  const shown = await remoteWorkerShow(runtime, getRemoteDispatch(db, 'ctx_followup00001')!)
  expect(shown.observation.reason).toContain(
    `msg_followupdone1 is unread on run:${runA.id} because that Run's coordinating chat cannot be reached.`
  )
})

function sessionCtx(runtime: OrcaRuntimeService, sessionId: typeof CHAT_A): RpcContext {
  // oxlint-disable-next-line typescript/consistent-type-assertions -- SAFETY: routeRemoteOwnedCall reads the session caller and runtime.
  return {
    runtime,
    orchestrationCaller: {
      address: formatOrcaSessionAddress(sessionId),
      terminalHandle: null,
      paneKey: null,
      orcaSessionId: sessionId,
      sessionId,
      workspaceId: 'ws_home'
    }
  } as unknown as RpcContext
}
