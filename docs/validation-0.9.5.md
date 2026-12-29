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

## Prior Windows run before the concurrency audit

Command `npm run qualify -- --variant=universal --require=alpha`, implementation `52f1e8269bd6922fda8f3ffc5396f3ba5c9c368e`. Previous universal picker SHA-256 `18a62898850d29bc5516fde7b23c8c1b672018240f49f570faa79a2c86cd625b`.

- 276 functional passes with two Unix-only skips, 57 incident checks, 22 stress passes, 389 isolated quota scenarios, 168 forecast histories, handoff stress and 22/22 detected mutations.
- In the slow burst 48 recipients saw one output each. Median 1,539 ms, p95 1,850 ms, maximum 1,889 ms. No quota timeout, lock timeout or delivery error.
- Four target packages and the universal picker, Windows upgrade, early reset and 25 first-use tests passed. The fixtures exercised rollback from 0.9.0 through 0.9.4 with intervening usage.
- Rechecked SHA-256, extracted the universal picker and passed 29 worker and forecast tests and the three native fixture scenarios against its runtime. Compared with 0.9.4, only the manifest and hook status version, the clock fix and the standalone worker module changed. No change to hook commands, timeouts, events or permissions.
- An empty isolated profile listed three untrusted hooks and four enabled skills on two CLI starts. Status, doctor binding and the three launch checks passed without creating a usage ledger. The CLI skipped temporary PATH aliases.

The local alpha gate passed. No native Desktop field credit, CI result, other OS qualification or stable sign-off follows from these checks. The installed 0.9.3 profile and trust were left intact.

## Windows concurrency audit, 2026-12-28

The original double read on `d8519fe` remains unexplained. Its test used shadow hooks, so the broken advisory pipe case below cannot account for that incident. The old run did not capture the timestamps needed to distinguish a clock change from other causes. No test demonstrated two simultaneous writers to the quota database or a duplicate daily debit.

### What changed in `5c81332`

- Hooks still take `BEGIN IMMEDIATE` in WAL mode before reading the cache or starting quota I/O. The existing deadline, retry delays and Windows wake mechanism are unchanged. A deadline that expires without a SQLite busy result now counts as `budget-exhausted`. A real busy timeout still counts as `lock-timeout`.
- A successful sample starts its 15-second lifetime at observation. A later bookkeeping timestamp could previously carry a sample past expiry, midnight or a quota reset. The reader also handles older rows with that split timestamp. A tentative weekly reading cannot hide the accepted reset deadline. Provisional accounting remains provisional.
- Failures retain their own retry time. The first commit now preserves the failed attempt even if the outage message cannot be written. A rejected clock sample can retry as soon as time advances beyond the last accepted sample. The existing one-tick wait remains bounded.
- The delivery transaction reloads the latest row and recipient. If settings invalidate the reading between commits, a changed threshold list defers the affected crossing until a fresh read. An unrelated credit edit still permits an urgent weekly warning. Future-dated quota and credit readings cannot claim receipts. There is no background refresh or extra turn.
- Doctor pins the cache and recipient reads to one SQLite snapshot. If the separate recovery file disagrees, Doctor reopens once. A persistent conflict still withholds the balance. The file and database cannot commit atomically. A crash during replacement can still require reconciliation.

### Reproduction and evidence

Run from a clean checkout on Windows with Node 24 and the Codex CLI. These tests use disposable profiles and synthetic quota. The optional native worker test uses a loopback responder.

```powershell
node --test --test-concurrency=1 test/concurrency.test.mjs test/plugin.test.mjs
node --test --test-name-pattern='pinned WAL|doctor cannot mix' test/stress/allowance.mjs
node scripts/qualify.mjs --variant=universal --require=alpha
node scripts/qualify.mjs --variant=catalog --target=windows-x64 --require=beta
node scripts/probe-universal.mjs (Get-Command codex.exe).Source
node scripts/probe-workers.mjs (Get-Command codex.exe).Source
```

Preserve `.local/qualification` between runs. The second invocation replaces the active report. Keep previous same-version archives and private kits separate from the rebuild. Identify these local candidates by checksum.

- The pre-audit universal ZIP failed 12 of the 13 new tests. The rebuilt ZIP passed all 13 plus six targeted locking and process tests. An independent successful-read case exhausted the deadline just after the first commit with no competing writer. Only the older ZIP called that a lock timeout. Both preserved the baseline and delivered once on retry.
- During the audit, 30 eight-process cold bursts passed the unchanged single-read assertion. Ten additional rounds each exercised 61 child processes with a pinned reader, an outage, a broken pipe, recovery, a no-op edit and a changed threshold. Each round performed exactly three reads, delivered once per affected recipient in each phase and passed `PRAGMA integrity_check`. Abrupt writer exit, long-lived readers, clock skew and reset cases also passed.
- Both full runs on `5c81332` passed on Windows x64, Node 24.17.0, SQLite 3.53.0. Each passed 292 functional tests including 70 required incident checks, 23 stress tests, 389 quota scenarios, 168 forecast histories, 160 handoff ledgers, 32 mutations, upgrade and reset rehearsals, and 25 first-use checks. Two Unix-only tests were skipped on Windows.

| Local gate | 48-process burst p95 | Maximum | Delivered once | Lock or quota timeouts |
| --- | ---: | ---: | ---: | ---: |
| Universal alpha | 1,826 ms | 1,892 ms | 48/48 | 0 |
| Windows catalog beta | 1,843 ms | 1,898 ms | 48/48 | 0 |

The intermediate universal picker SHA-256 at `5c81332` is `f9766bf5d41c9acae570d5eddd3fe2a833c78ca3518de7b1d5161f9e4ec696cc`. The intermediate Windows catalog SHA-256 is `82ae4e83cbce100a4046e3e9979d0ce0523c2d5098f842918a4ea9a2caae73ad`. Independent rebuilds matched. Across the six ZIPs only `core.mjs`, `credits.mjs` and `plugin.mjs` changed. Hook commands, permissions, manifests and database schema stayed the same.

The optional CLI probes used Codex 0.180.0-alpha.5.1. One worker probe completed its scenarios but failed cleanup with `EPERM`. The temporary profile contained a plugin sync lock and read-only Git pack files. The exact handle owner was unverified. Both probes now restrict Git transports to local files. Only the worker fixture disables plugins. Six consecutive worker reruns completed all three scenarios and cleanup. The discovery probe still found three untrusted hooks and four enabled skills on two launches. Codex skipped PATH aliases under the temporary home. The three launch checks, status and doctor binding passed.

These results cover isolated Windows fixtures. A successful output write cannot establish model receipt or guarantee exactly-once delivery across a crash between output and the final commit. No hosted model, live upgrade, hook trust change, CI result, native Unix qualification or stable promotion was part of this audit.

### Follow-up on short reader locks

In ten additional Windows overlap trials, one of 727 Doctor reads returned busy during concurrent hooks and passive WAL checkpoints. A controlled exclusive writer established that the old diagnostic could report unavailable even when the lock cleared as the first connection closed. Doctor now makes at most one immediate retry for either a busy database or a recovery mismatch. It does not add a blocking SQLite timeout. Continuously held locks remain visible with no spendable balance.

After the change, 20 Windows trials with 2,900 callbacks, 100 synthetic reads, 1,444 Doctor checks and 977 passive checkpoints produced zero mixed reports, busy diagnostics or integrity failures. This finite run cannot guarantee a future read will never be busy. The automated stress suite now overlaps passive checkpoints and real hook processes with repeated Doctor reads. It checks accounting consistency and safely unavailable results. A deterministic regression covers both the released and retained lock.

The original universal archive failed 13 of the expanded 14 concurrency checks. The updated universal archive passed all 14 and seven additional process and lock checks. The current candidate SHA-256 values supersede the intermediate builds above.

| Archive | SHA-256 |
| --- | --- |
| Universal picker | `bc1bc37c237629786dedf2f6cd5c4799c66948e933da8967debc8f570dffe982` |
| Windows catalog | `c49aa78d6cacfbf96fea3593a95a32bee31d50516226d7cafb617e68a0540816` |
| Windows picker | `11dbd463d09910b7c26f4b25a43cf1bff354f7e0f6b6992d8cbfedccafef7c96` |
