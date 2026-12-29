# Platform compatibility and delivery evidence

## Phone requests

In 0.9.7, Fuel Override prefers a [native advisory choice](settings.md#using-a-phone) for temporary changes on a host that offers `request_user_input_async`. Windows Desktop and a phone both displayed clickable options in one chat with 0.9.5 installed. Neither an OS-wide mobile qualification nor a packaged 0.9.7 round trip follows from that check. The exact tool and reply formats are client-dependent. Decline or a missing match leaves the current setting intact. Desktop review remains available.

In the separate 0.9.6 isolated Windows test with CLI 0.180.0-alpha.5.1, default mode listed the synchronous question tool but rejected its use. Plan mode accepted an answer from a scripted test client. Both an answered question and an interrupted question produced a resolved notification. The plugin has no documented way to verify the human origin of these events. That earlier experiment did not exercise a phone.

## 0.7.11 runtime policy

Ordinary packages require external Node.js 24 with SQLite. No runtime is downloaded or installed by Fuel Guard. Inspect runtime.source, runtime.version, runtime.platform and runtime.arch in a profile status check to see which interpreter ran the check. These fields describe that process only. A manually chosen interpreter can differ from the hook's. Private runtime experiments are excluded from standard distribution and have no desktop upload qualification.

## Target inventory

The [Codex hook contract](https://developers.openai.com/codex/hooks) describes PLUGIN_ROOT, PLUGIN_DATA and plugin trust. Review SessionStart, UserPromptSubmit and PostToolUse. Handlers use hook_event_name, session_id and optional agent_id. Confirmation requires prompt. No separate daemon or global instructions are required.

| Target | Hook and Node 24 | Codex candidates | Evidence |
|---|---|---|---|
| Windows x64 | PowerShell, standard Program Files Node | WindowsApps CLI on PATH, per-user OpenAI/Codex/bin builds, absolute PATH | 0.7.9 desktop upload, 0.7.10 isolated tests |
| macOS arm64 | /bin/sh with /opt/homebrew/opt/node@24/bin/node, /opt/homebrew/bin/node or /usr/local/bin/node | ChatGPT.app and Codex.app bundles, /opt/homebrew/bin/codex, then common Unix locations | Proposed paths. Shell, import and permissions need a Mac |
| Linux x64 | /bin/sh with /usr/local/bin/node or /usr/bin/node | Common Unix locations | CLI fixture only. Desktop upload and execution unverified |
| Linux arm64 | Same as Linux x64 | Common Unix locations | Package only. Tester's CPU unknown |

In 0.8.2 macOS checks /Applications first and then ~/Applications. Within each directory it prefers ChatGPT.app then Codex.app. Inside Contents/Resources it tries codex-cli/CodexCLI.app/Contents/MacOS/codex before codex. Both layouts were [reported upstream](https://github.com/openai/codex/issues/46623). The 0.8.1 Mac tester found Node 24 with SQLite and a working ChatGPT CLI 0.177.4 but stopped before installation. The precise layout and live operation remain unverified. The first eligible executable wins. No public path override, fallback on RPC failure or extra CLI installation is assumed. Check the extracted picker before trusting hooks using `/bin/sh "$PWD/launch.sh" check-cli`. This only reports local discovery.

Common Unix locations in order are /usr/local/bin/codex, /usr/bin/codex and $HOME/.local/bin/codex. Node and Codex must be executable. The Unix launcher is read by /bin/sh and needs no execute bit. Skills use the same absolute launch.sh. A shell-only version manager may be unavailable to the GUI. Report missing prerequisites once. Never escalate solely to retry hook enumeration.

Record OS, CPU, client, upload availability, resolved hook shell, substitution, sandbox access and actual execution separately before claiming native support. Windows remains the ZIP build host. Runtime bundling and cross-device exchange are outside 0.7.10.

## CLI support policy

The private alpha support floor is Codex CLI 0.167.0-alpha.3.2, the oldest build qualified here for reader testing. Earlier versions are untested. This is a documented prerequisite without a runtime version gate.

In 0.7.0 the 0.177.3 desktop-bundled CLI installed the plugin and enumerated its hooks and skills in a disposable profile. With no per-user Codex bin tree the reader failed before launching that CLI. In 0.7.1 both readers use the same resolver. It checks the bundled desktop CLI on PATH, then the current LocalAppData installation, then other absolute PATH entries. An empty or relative PATH entry cannot select a project executable. Qualify reader and installation separately when multiple executables are present.

## Qualification matrix

Windows 11 x64, desktop 26.1209.4107.0, CLI 0.167.0-alpha.3.2, Node 24.17.0. Rows distinguish observation from inference. The target is [GPT-6.3 Astra Persistent Mode](https://openai.com/index/introducing-gpt-6-3-astra/). The request to use that mode is not proof that the client selected it.

| Run | Hook invocation | Output | Confirmed agent receipt | Checkpoint or stop |
|---|---|---|---|---|
| Earlier installed 0.3.3, mode and model unknown | Automatic prompt and tool events | Synthetic crossing | Matching receipt before and after daemon retirement | Test only |
| Private alpha, ordinary disposable profile | Registered commands invoked manually | Target matched, peer quiet | Unverified | Unverified |
| Private alpha, controlled 24-hour gap | Simulated tool events | One urgent advisory, delayed sink | Unverified | Unverified |
| Private alpha, confirmed Astra Persistent Mode | No verified session | Unknown | Unknown | Unknown |

## Runtime boundary

The local experimental app-server JSON schemas were regenerated in a disposable CODEX_HOME. HookStartedNotification identifies the thread, turn and hook run. TurnStartParams allows an open-ended effort string. Persistent approval and persistent thread fields describe other features. No verified Persistent Mode signal was found for the three subscribed hooks. The redacted fixture comparison exercises session_id, optional agent_id and hook_event_name with and without model and effort hints. Unknown stays unknown. No raw prompt, tool payload or entire hook event belongs in evidence.

| Interface | Available to | Limit |
|---|---|---|
| account/rateLimits/read | Signed-in local account reader | Shared balance only |
| ThreadGoalSetParams.tokenBudget | Authorized client with a thread ID | Goal tokens, no verified weekly floor or wall-time budget |
| TurnSteerParams | Client addressing a loaded thread and expected active turn | No established link from this helper to the desktop turn |
| TurnInterruptParams | Authorized client with thread and turn IDs | No verified plugin authority or cancellation of external jobs |
| ThreadCompactStartParams | Client requesting context compaction | No durable handoff guarantee |
| PreModelRequest and PostModelRequest | Diagnostic hooks | [Hook documentation](https://learn.chatgpt.com/docs/hooks) excludes blocking or context injection |

The package uses no goal mutations, steering, interruption or monitoring turns. No enforced spending or time limit is claimed. A user may request a durable handoff. Preserve task requirements, branch and commit, relevant source hashes, candidates, check results, native task IDs and independently running operations. Reconcile these operations before any retry.

## Measurements and repeat procedure

Run `node --test test/persistence.test.mjs`. Fake time advances 86,400,000 ms between samples. A 21% to 4% jump skips two stages and ends one shared point below 5%. The sink waits 25 ms. Timing of the actual crossing inside the gap is unknown. A separate targeted synthetic fixture produces a digest at 42,000 ms, suppresses peer and duplicate attempts and expires after five minutes. This measures fixture issuance, not a model response. A second case reopens SQLite, interleaves worker and parent readings across reset and local midnight, and checks that compaction events trigger no polling.

For live qualification, use an authorized task on a disposable profile in each mode. Record explicit client selection, build, model, pseudonymous recipient, hook count and timestamps. Use the same synthetic crossing and an unrelated control. Compare the code acknowledged in the intended chat with the stored digest locally. Record acknowledgement time minus arming time, observed action, pending operations and observed shared threshold undershoot separately. Never force a real drop. Leave a missing measurement unknown. Do not label a mode supported based on a successful handler exit.

Doctor's observation is recipient-specific. It shows elapsed gaps between committed hooks including idle periods. Sample gaps reflect readings seen by that recipient. No bound exists for unobserved intervals. A healthy shared reader cannot establish another thread's hook activity. A handler write may be retried after a crash before commit.

## Worker observation

0.9.5 adds an optional local report for a supervisor that **already owns a Codex app-server connection**. The Desktop plugin continues to monitor shared account usage only. No worker endpoint is opened, no hooks are added and there is no automatic steering or interruption. A second app-server could not see the disposable workers on the first. Running the report in another chat cannot attach it to the Desktop client.

### Live supervisor integration

The supervisor may import `workerJournal` from the picker's `worker.mjs` or the development checkout's `src/worker.mjs`. Use a dedicated private Node 24 SQLite database with a bounded busy timeout. Do not point it at a Fuel Guard accounting database. The module accepts native objects already received by the supervisor. It performs no RPC. The owner must authenticate its own event source. Structural checks do not authenticate arbitrary JSON.

```js
import {DatabaseSync} from 'node:sqlite'
import {workerJournal} from './worker.mjs'

const db = new DatabaseSync(privateDatabasePath, {timeout: 1000})
const journal = workerJournal(db)
const key = journal.bind({root, worker, spawn, started}, receivedAt)
```

- Supply the root and worker thread objects from the owning runtime. Obtain worker metadata using `thread/read` without turn history. Supply the parameters of the root's completed spawn item as `spawn`, and the parameters of the worker's first `turn/started` as `started`. Use receipt times in epoch milliseconds. Collect these facts before consuming usage. If they arrive out of order, buffer only the minimal fields needed and preserve their original observation times. Do not infer the recipient from a folder, parent shell, name or text.
- Only a direct, distinct, newly spawned worker's first turn is supported. The verified session ID, parent thread and turn, native spawn call ID, worker thread and worker turn form the key. A fork, additional turn, ambiguous relationship or missing native record is unsupported. Retain the key privately or recover it by rebinding the same proof. Keep one journal per trusted supervisor. Close the database on shutdown.
- Route only matching `thread/tokenUsage/updated` and `turn/completed` notifications. Pass the exact method, parameters and timestamp to `journal.record(key, event, at)`. At an existing, independently verified active-worker boundary call `journal.boundary(key, {threadId, turnId}, at)` for the matching recipient. For a usage update its own parameters supply both IDs. No model request is needed. A null result needs no action. A returned advisory goes to the **supervisor only**. A claim commits before return. Inspect `journal.report(key)` after a lost response. Never resend on an uncertain result. Failed writes should be reported locally and should not halt the job.
- The initial request-input levels are 40,000 for review, 50,000 for a checkpoint request and 60,000 for an urgent request. Configure the third bind argument as `{levels: [40000, 50000, 60000], enabled: true}`. Use `journal.override(key, {enabled: false}, at)` on an explicit user decision. Changing policy clears pending advice. Levels already reached stay consumed for this worker turn. Do not accept overrides from worker text. These controls have no spending authority.
- Jumping past several levels yields only the highest pending advisory. A new lower reading can invalidate a pending request. Late, stale (over 90 seconds), mismatched and terminal observations cannot deliver. A missing boundary can lose an advisory. Overshoot measures request input above the threshold when first observed. Delay measures receipt to claim, excluding all delay before the native event. A long request can overshoot arbitrarily.
- `journal.report(key, at)` shows configured and requested model/effort, measured elapsed time, last fresh request input while active, peak observed request input, cumulative input appearances, cached subset, output, supervisor claims, retries, work and outcome. Request input is a proxy. Actual context peak, costs, worker receipt and missing fields cannot be inferred. Counters are snapshots. Cache hits are already included. Add authoritative absolute values with `journal.annotate(key, {retries: 1, work: {unit: 'accepted bytes', value: 24}})`. Other units include `accepted functions` and `accepted items`. Never infer retries from repeated usage events.

### Private checkpoint and independent jobs

Call `journal.saveCheckpoint(key, data, expectedRevision)` with revision zero for a new checkpoint. Read `journal.checkpoint(key)` after a restart or uncertain write. The revision and verified identity are included automatically. Supply only reviewed local content. A supervisor must verify the actual file hashes and job status independently.

```js
const data = {
  requirements: ['Preserve the reference behavior'],
  sourceHashes: [{source: 'input.c', sha256: verifiedDigest}],
  candidate: 'local candidate revision 3',
  checks: ['build passed', 'verification pending'],
  operations: [{system: 'runner', reference: 'packet-1', nativeId: null, status: 'unknown'}]
}
const revision = journal.saveCheckpoint(key, data, 0)
```

Use an empty operations array when nothing is outstanding. Preserve each job's stable local reference. When an acknowledgement is lost, look up the existing job in the original scheduler before considering any retry. Without a match, leave it unknown. Record a verified status with `journal.reconcile(key, {system, reference, nativeId, status}, revision)`. Allowed verified statuses are queued, running, succeeded, failed and cancelled. Subsequent checkpoints must preserve the reconciled entries. A stale revision, changed native ID or conflicting terminal state fails. Identical retries are idempotent. The journal cannot launch, cancel or resubmit anything.

### Offline report

Pipe one private JSON object into `node worker.mjs --report`. From source use `node src/worker.mjs --report`. Supply `evidence` with the four minimal native objects above, `boundAt` in milliseconds, and `events` containing ordered `{at, method, params}` objects. Optional `options` and `annotations` use the bind and annotation shapes above. Limit the input to 1 MiB and 2,048 events. Only include the relevant worker. Omit messages, paths, logs, raw transcripts and credentials. Replay uses memory, labels simulated claims and cannot route advice. Its result is local and includes native identifiers. Do not paste it into a public issue.

The CLI proof used scripted loopback responses on Windows with Codex 0.180.0-alpha.5.1. The owning client could interrupt a disposable worker or steer it with an expected turn ID. Steering caused another request inside the same turn. These actions are excluded from the shipped module. See the repository's `protocol/worker-0.180.0-alpha.5.1.md` for coverage and limits.
