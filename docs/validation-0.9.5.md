# 0.9.5 worker observation qualification

## Decision

Use the opt-in library only from a supervisor that already owns the worker's app-server events. Offline replay is a local analysis tool. Neither is automatic Desktop monitoring. All normal hooks still use the quota path and cannot load worker records. No worker command, model turn, application credential, chat instruction, global trust decision or project scan is required for normal monitoring.

See [the integration guide](compatibility.md#worker-observation) and [the installed protocol record](../protocol/worker-0.180.0-alpha.5.1.md). The supervisor is responsible for obtaining authentic events and honoring user preferences. The library checks internal consistency and offers a local advisory once per reached level, with no claim of model receipt. The checkpoint data is private and remains separate from normal diagnostics.

## Runtime and negative control

On 2026-12-28 Windows x64, Node 24.17.0, Codex CLI 0.180.0-alpha.5.1, `node scripts/probe-workers.mjs <absolute-cli-path>` generated the installed schema and tested three Windows-native worker scenarios with a loopback fixture. Each ran exactly one worker turn and left a second active, unrelated thread intact. There was no hosted model. The supplied counts and responses were scripted.

The observer received 39,000, 63,000 and 30,770 request input tokens in that order. It issued one urgent supervisor advisory at 63,000 with 3,000 tokens of observed overshoot. The summary preserved the 63,000 peak and 132,770 cumulative input appearances, including 120 cached tokens, with 21 output tokens. A different app-server had no such loaded threads. The owner-only experimental steering test needed two requests within a turn. The separate interrupt test ended the worker without ending the parent or control. Both operations remain excluded from the shipped module.

## Regression and durability

`npm run test:workers` covers ambiguous parent and worker IDs, changed folders, exact turn correlation, gaps, stale and out-of-order data, overrides, all three thresholds, skipped levels, independent jobs, missing acknowledgements, bounded replay and no raw input on errors. 128 packets each received 24 synthetic observations and duplicates. Eight processes competed to claim one advisory. The winner exited without acknowledging it and a second wave of eight saw no repeat. Checkpoint retries preserved the job inventory, identified conflicts and required independent native status. These are local tests with simulated jobs.

## Initial failure retained

The full run on `d8519fe` failed the existing eight-process cold-read assertion. Two reads occurred instead of one. All other suites passed. The failure report and superseded ZIP (SHA-256 `f744e9c7362c884c397ea6b77c618ebc71676e147c0107c1e3870534c0ecc390`) are retained locally outside dist. The original test lacked timestamps. 40 sandbox and 120 ordinary Windows instrumented bursts did not reproduce the failure. Its exact cause remains unverified.

Injecting four milliseconds of clock backstep into a second hook reproduced duplicate reading. The fix waits once for at most one nominal 16 ms tick if there is budget, then rechecks actual time before evaluating cache age, day and reset. An uncorrected future sample remains unusable. A reset during catch-up still forces a read. Both clock tests passed 12 consecutive reruns and a mutation test. The original assertion still requires a single read. A future recurrence records only age and state categories from its synthetic cache.

## Clean Windows run

Command `npm run qualify -- --variant=universal --require=alpha`, implementation `52f1e8269bd6922fda8f3ffc5396f3ba5c9c368e`. Universal picker `dist/fuel-guard-0.9.5-universal-picker.zip` SHA-256 `18a62898850d29bc5516fde7b23c8c1b672018240f49f570faa79a2c86cd625b`.

- 276 functional passes with two Unix-only skips, 57 incident checks, 22 stress passes, 389 isolated quota scenarios, 168 forecast histories, handoff stress and 22/22 detected mutations.
- In the slow burst 48 recipients saw one output each. Median 1,539 ms, p95 1,850 ms, maximum 1,889 ms. No quota timeout, lock timeout or delivery error.
- Four target packages and the universal picker, Windows upgrade, early reset and 25 first-use tests passed. The fixtures exercised rollback from 0.9.0 through 0.9.4 with intervening usage.
- Rechecked SHA-256, extracted the universal picker and passed 29 worker and forecast tests and the three native fixture scenarios against its runtime. Compared with 0.9.4, only the manifest and hook status version, the clock fix and the standalone worker module changed. No change to hook commands, timeouts, events or permissions.
- An empty isolated profile listed three untrusted hooks and four enabled skills on two CLI starts. Status, doctor binding and the three launch checks passed without creating a usage ledger. The CLI skipped temporary PATH aliases.

The local alpha gate passed. No native Desktop field credit, CI result, other OS qualification or stable sign-off follows from these checks. The installed 0.9.3 profile and trust were left intact.
