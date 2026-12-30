# 0.9.9 audit follow-up

Windows x64 · 30 December 2026 · local qualification only

Tested code `7c772e15aa7dd417d13cd189b068d2e8661a9887` on the 0.9.9 development branch. The [original contention measurements](validation-0.9.9.md) describe the earlier candidate. For this revision use `fuel-guard-0.9.9-universal-picker.zip` with SHA-256 `40b7b206b9fc3d09c1f2517c11682fce138c553b1c4e6cb37a26ce9754a3342a`. No release, push, active plugin replacement, hook trust change or live spending decision was part of the run.

## Findings and regression checks

The first focused run on the previous code failed 14 of 15 cases. The control passed. Further cases cover threshold edits, rollback and incomplete histories. [The incident registry](../scripts/incidents.json) requires a passing case for each finding. [Mutation testing](../scripts/mutations.mjs) reverses one part of each fix to check that the relevant test fails for an assertion.

| Finding | Correction | Expected result |
|---|---|---|
| A1. A quota drop observed before reset was lost while reacquiring the writer. | Debit the applicable existing ledger at the accepted observation time. Evaluate warning freshness, grants and expiry at publication time. | An 80 → 68 reading followed by 99 after reset counts 13 points once and leaves 2 of 15. Midnight cannot transfer yesterday's usage to a new day. |
| A2. A previous daily warning could suppress guidance when temporary relief ended. | Retire the affected warning receipt when a confirmed change actually lifts that band for its scope. | A returning recipient gets one applicable warning even when idle throughout the grant. A thread-only grant leaves peers alone. Expiry, revocation, waiver and all three reset choices are covered. |
| A3. A partially recovered window lost the only pending event. | Keep crossing generations by level and the delivered severity by recipient and window. Coalesce jumps and retain hysteresis. | After a drop to 4 and recovery to 9, an unwarned chat gets the 10% advisory. A chat already warned at 5 stays quiet. Test both windows, failed output, legacy receipts, edits and restart. |
| A4. Locking both writers could conceal a lost refresh. | Keep the normal counter when possible. If the ledger cannot save it either, try one empty marker per build and local date. | Two recorded successes out of three calls leave the history incomplete. The affected day's success percentage is unknown. The field gate rejects the gap even when the total is edited to zero. |

See [continuity regressions](../test/audit-continuity.test.mjs) and [metrics retention tests](../test/reliability.test.mjs). A marker provides a lower bound. It cannot recover the precise count of events lost while storage was blocked. The 30-date retention test checks read-only behavior, build separation and preservation of unrelated content.

## Qualification

Both clean Windows runs used `node scripts/qualify.mjs --variant=universal --require=alpha` with separate temporary data. The CLI reported `0.180.0-alpha.5.1`. The assessment covers each recorded step, including first use and upgrade on Windows. Every target was packaged and independently rebuilt. Both runs produced the digest above. The 17 universal module bodies matched the tested source after line-ending normalization and the expected platform preamble. All 12 local ZIPs across 0.9.8 and 0.9.9 matched their sidecars. All 17 installed module bodies still matched the 0.9.8 archive.

| Suite | Node 24.17.0 | Node 24.24.0 |
|---|---:|---:|
| Completed stages | 19/19 | 19/19 |
| Functional tests passed | 365 | 365 |
| Expected Unix-only skips | 2 | 2 |
| Required incidents covered | 118/118 | 118/118 |
| Stress | 27/27 | 27/27 |
| Quota simulations | 389/389 | 389/389 |
| Forecast histories | 168/168 | 168/168 |
| Mutations caught | 61/61 | 61/61 |
| Windows first use | 29/29 | 29/29 |
| Universal stage | Alpha | Alpha |

Each run also covered 160 simulated ledgers, 960 merge orders, 5,760 previews, 12 competing processes, upgrade, early reset and paired rollback. The skips are Unix executable permissions and Unix launcher discovery. The Windows suite exercises disposable plugin profiles with a synthetic account. No hosted requests or live user confirmations are needed.

| 48-recipient workload | Node 24.17.0 | Node 24.24.0 |
|---|---:|---:|
| Normal first pass, max wall time | 48 once, 1,776 ms | 48 once, 1,755 ms |
| Slow copy first pass, max wall time | 48 once, 1,830 ms | 48 once, 1,840 ms |
| Deliberate overload, first pass | 31 | 29 |
| Deferred by a lock timeout, delivered on retry | 17 | 19 |
| Further repeats | 0 | 0 |

The limits stayed at 1,700 ms for the provider, 2,200 ms internally and three seconds for the launcher. The injected overload is deliberately beyond the normal workload. A deferred warning needs a later eligible hook. There is no background retry.

## Independent checks

- Replayed the original four findings and their controls on source (13/13) and the universal archive (14/14). The extra archive test held a real SQLite writer across a simulated reset. A reading 158 ms before the reset published 77 ms after it. The low stayed at 68 and the final usage was 13. During simultaneous contention the recovered guard reported healthy current readings, two recorded successes, at least one missed refresh and no percentage for that date.
- The combined comparison deliberately includes the old build and a separate unresolved fault. It produced **28 passes and 12 failures**. Nine failures reproduced A1–A3 on a disposable 0.9.8 copy. The remaining three came from the post-output fault below, once each on 0.9.8, 0.9.9 and source. The old build lacks the new publication path for A4. The original live profile was never used for injection.
- Ran all 19 continuity cases in each of America/New_York, Europe/Berlin, Asia/Kathmandu, Australia/Lord_Howe and Pacific/Kiritimati using Node's process timezone on Windows. A separate local reference kept receipts per threshold and recipient. It agreed on 91,014 comparisons over 29,282 four-sample paths across both windows. The reference used remaining values 4, 5, 8, 9, 10, 13, 14, 20, 23, 24 and 40, with active, intermittent and idle recipients. It serialized state between observations and dropped selected outputs.
- The extra native-choice matrix passed 700 cases in ten zones plus 16 SQLite checks. A disposable app-server exchanged a scripted question and reply with a loopback provider in one local fixture turn. This checks transport only. It cannot verify a physical Desktop or mobile confirmation. The isolated CLI listed three untrusted hooks and four enabled skills in two projects. Read-only status and the three echo launches passed. The clean catalog test covered a synthetic warning, outage, reconciliation and uninstall. The standalone Windows private-kit case passed again.

## Storage and launcher timing

The [per-run measurements](benchmark-0.9.9-audit.json) retain warmups, errors and late results. The slow-copy comparison on Node 24.17.0 uses an instrumented source copy and starts workers directly. Ten measured runs of 48 recipients with 5,000 retained sessions and a 1,400 ms simulated read gave the following results. Run zero is excluded from both totals.

| Build | Outputs | Lock timeouts | Reads | Max elapsed | Over internal budget |
|---|---:|---:|---:|---:|---:|
| 0.9.8 | 281/480 | 199 | 10 | 2,424 ms | 34 |
| 0.9.9 | 480/480 | 0 | 10 | 1,977 ms | 0 |

The separate launcher test uses the unedited Windows command from the universal ZIP, a fake stdio provider delayed by 1,400 ms and two disposable project directories. The harness observes output and exit against the manifest deadline, allowing the process to finish so late results are visible. Each cohort issued one read and recorded one 15-point simulated debit. Repeating in the other directory produced zero additional warnings. Counts below include every 0.9.9 cohort.

| Launcher | Recipients per cohort | Cohorts | Outputs before 3 s | Max exit |
|---|---:|---:|---:|---:|
| Windows PowerShell 5.1 | 8 | 1 | 8/8 | 2,724 ms |
| Windows PowerShell 5.1 | 12 | 7 | 73/84 | 3,117 ms |
| PowerShell 7 | 8 | 1 | 8/8 | 2,593 ms |
| PowerShell 7 | 12 | 5 | 60/60 | 2,315 ms |
| Direct Node control | 8 | 1 | 8/8 | 1,649 ms |
| Direct Node control | 12 | 4 | 48/48 | 1,728 ms |

**Open timing risk.** All 12 Windows PowerShell 5.1 processes in the first 12-way burst exited late. Eleven outputs arrived late, the last at 3,093 ms. The six repeats finished within 2,179 ms. The cause of the outlier is unresolved. A real host that enforces the three-second timeout might miss those warnings. The lab cannot establish receipt by the model. No timeout was raised.

**Known repeat window.** In the separate R1 replay the pipe succeeded, then three recovery-file replacement attempts failed with simulated Windows `EPERM`. The next hook could repeat weekly and daily guidance. The usage stayed at 15 points once. One transient denial recovered without a repeat. This pre-existing output and receipt boundary remains open.

## Reproduction and scope

Use [the Windows reproduction commands](validation-0.9.9.md#reproduction) on the tested commit and keep each report before the next run. The synthetic benchmark for the previous build exits nonzero on lock timeouts. Run `node --test --test-concurrency=1 test/audit-continuity.test.mjs test/reliability.test.mjs` for the tracked regression set. The extra comparison harness and reference sweep are local audit evidence outside the standard suite.

Both Windows runs qualify the universal candidate for local alpha only. CI on this revision, independent Desktop receipt, native macOS and Linux tests, field coverage and release approval remain open. Keep the installed 0.9.8 profile in place. No plugin rollback is needed. Future installation trials still require [paired rollback](settings.md#upgrade-and-rollback). The local instruction correction resolves the installed Fuel Doctor skill without a fixed cache version. It does not change plugin configuration, hook trust or daily spending authority.
