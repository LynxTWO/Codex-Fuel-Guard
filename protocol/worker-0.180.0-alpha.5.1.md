# Worker observation in Codex CLI 0.180.0-alpha.5.1

Windows x64, Node 24.17.0, 2026-12-28. Review against the [app-server reference](https://developers.openai.com/codex/app-server/) and [hooks reference](https://developers.openai.com/codex/hooks/) when upgrading.

## What was exercised

Run `node scripts/probe-workers.mjs <absolute-codex-executable>` in a development checkout. This explicit **test** starts two isolated stdio app-servers, generates the installed standard schema, clears inherited profile and authentication variables and binds a scripted Responses fixture to loopback. The [custom provider](https://developers.openai.com/codex/config-advanced/) is selected explicitly before starting the disposable turns. Only the test script starts synthetic work or issues control requests. No hosted inference, persistent installation or real hook approval is involved. The fixture exercises the native client with scripted output and synthetic usage. It cannot measure model compliance or real token accuracy.

| Surface | Observed or documented capability | Guard decision |
|---|---|---|
| Owning client | Native collaboration item, child turn events, usage snapshots, metadata via thread/read | Opt-in observer for a cooperating supervisor |
| Second app-server with same disposable profile | Empty loaded list and error -32600 on steering and interruption of this ephemeral worker | No sibling discovery, polling or external attachment |
| Desktop and ordinary installed hooks | No owner event stream or control channel demonstrated | No automatic worker observation or delivery |
| PreModelRequest and PostModelRequest | Present in generated hook event enum. Documentation describes per-attempt diagnostics and no authority to block or change context | No new handlers. Diagnostic behavior was not re-tested with trusted hooks |
| MCP and other clients | No separate worker control capability established | Unsupported |

## Correlation and accounting

The native collaboration item in `item/completed` has type `collabAgentToolCall`, tool `spawnAgent`, a task call ID, a sender and one receiver. The receiving thread shares the root session ID but has its own ID. In this fixture a child `thread/started` was not required. Read the child via `thread/read` with `includeTurns: false` on the owning client. Check `parentThreadId`, `source.subAgent.thread_spawn.parent_thread_id`, depth and session membership. Match the child's `turn/started` and its `rootTurnId` with the spawning root turn. Use the turn ID and thread ID together for all subsequent events. The metadata model and reasoning effort represent configuration, not proof of execution.

In one worker turn, three scripted reads yielded 39,000, 63,000 and 30,770 in `thread/tokenUsage/updated.tokenUsage.last.inputTokens`. The final `total.inputTokens` was 132,770 including 120 cached input appearances, with 21 output tokens. These are provider counters. Last request input is a labeled proxy, not a preflight measurement, context capacity or peak between events. Compaction, forks, missing events, cancellation and incomplete provider data can invalidate inferences. Neither pricing nor subscription consumption follows from these counts.

## Control experiment

During each separate probe an unrelated control was held open, checked and completed normally. The parent also finished normally. With a wrong expected turn the owner rejected steering. With the exact active worker and turn, a fixture marker reached the next worker request once and never appeared in the root or control. **Steering produced two worker requests within one turn** and can add cost or disrupt ongoing work. In a separate run `turn/interrupt` returned success and the worker reported interrupted. That result says nothing about a compiler, queue or operating system process. Neither control is enabled in Fuel Guard. No request was issued against a real task or across a Desktop session.

Repeat after CLI changes. A schema match alone cannot establish visibility, cancellation behavior or safe receipt. Stop at unsupported when a client cannot supply exact native records.
