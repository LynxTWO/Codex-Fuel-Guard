# 0.9.9 qualification — Windows SQLite contention

This is the original candidate record. The [audit follow-up](validation-0.9.9-audit.md) identifies the corrected 0.9.9 build, its new ZIP digest, repeated qualification and outstanding risks.

Windows x64, 2026-12-29. Tested code `00d04cb412e80aac845f4f77af1228d4870ccba8` against 0.9.8 `ddf460175c08fae7a5a44a8d79bef23515cdfdb7`. All fault injection, account responses, writes and launcher tests used disposable profiles. The installed 0.9.8 plugin remained in use.

## Incident and diagnosis

On [the first Windows attempt](https://github.com/tuhs1985/Codex-Fuel-Guard/actions/runs/52551018485/attempts/1), 23 of 48 processes delivered the daily advisory. CI recorded 24 lock timeouts, one unclassified error and zero quota timeouts. The 95th percentile from spawn through exit was 3,379 ms. [The unchanged rerun](https://github.com/tuhs1985/Codex-Fuel-Guard/actions/runs/52551018485/attempts/2) delivered all 48 in a burst with a *longer* provider read. The old report cannot identify a particular runner or disk stall.

In 0.9.8 the refreshing hook held SQLite's only writer while waiting for the provider. Other hooks queued behind it, then validated their recovery file and committed receipts in sequence. A slow provider and even short serial file delays could exhaust the remaining time. Another failure path ran out of budget before a second acquisition without encountering SQLite busy at all. A single error label obscured this distinction.

In 0.9.9 one hook reserves the refresh in a short transaction and releases the writer before calling Codex. Peers wait outside transactions. The owner must still hold a valid 1,900 ms reservation and match the last accepted observation and account before publishing. It reloads intervening ledger, policy and recipient edits. A peer up to 16 ms behind the owner respects the reservation. This never extends expiry. A displaced owner cannot clear a successor's row. A dead owner can delay peers until expiry. An expired attempt may require another read.

A bounded guard protects the handoff to the receipt transaction for up to 100 ms. Peers avoid opening the recovery file across that handoff. Normal readers validate the file before entering the writer and check its identity and accounting digest again under lock. Missing or changed evidence takes the full validation path. The writer retries only transient Windows rename conflicts on the same flushed recovery file. The 1,700 ms provider ceiling, 2,200 ms internal budget and three-second hook timeout are unchanged.

## What failed during development

- A Windows peer could displace a new owner when the two processes disagreed about the current millisecond. A live reservation now distinguishes ordinary skew from impossible future dates. Both mutations are detected.
- A delayed receipt publication could race a peer opening the recovery file on Windows. The regression test requires the writer check even if the visible reservation has expired or the initial schema lookup reported busy.
- On Node 24.24.0, one intermediate build delivered 44/48 under delayed recovery reads. All four timeouts occurred while acquiring the writer after waiting for the shared read. In ten additional randomized-order comparison runs that schedule missed three first attempts. Shortening the backoff earlier in the remaining budget delivered 480/480 in the corresponding ten trials. That improvement alone did not hold up under sustained load.
- The next build (`f29a977`) passed all three local packages. Two additional Windows runs on Node 24.24.0 still missed two and three of 48 delayed-copy warnings. Alternating the two runtimes reproduced failures on both. The original approach listened for WAL writes. Such an event can arrive while SQLite still owns the writer. A process that loses the race can then wait another Windows timer tick. In a three-run comparison the WAL listener missed five of 144 deliveries. A post-commit signal missed none. A separate reproduction with the final create/remove approach passed four 48-process runs for each of two rearming schedules.

The final Windows listener uses a zero-byte `writer-ready` file created exclusively and immediately removed **after** a refreshing or contended writer commits. This event only suggests a retry. Each peer must acquire SQLite and recheck ownership. The notification test fails against the prior code and verifies a second connection can write when the signal is emitted. A stale marker is never overwritten or removed. If a crash leaves one behind or directory events are unavailable, timed retries still work with less headroom. A release-only prototype failed the older-writer regression. The final listener also accepts one early WAL hint and stays subscribed for the post-commit event. The same test now passes, as do denied and disconnected directory notification checks. No watcher runs outside a contended hook. No service or additional hook permission is required.

## Final checks

The complete universal qualification on Windows covers six archives, repeat packaging, first use, upgrade, rollback, reset, regression, simulation and mutation checks. These runs used the installed Windows versions of Node locally. No GitHub run was triggered.

| Node | Regular p95 / max (ms) | Delayed copy p95 / max (ms) | Overload first / retry / repeat |
|---|---:|---:|---:|
| 24.17.0 | 1,825 / 1,856 | 1,933 / 1,976 | 29 / 19 / 0 |
| 24.24.0 | 1,809 / 1,819 | 1,890 / 1,910 | 29 / 19 / 0 |

Both regular and delayed-copy bursts on both runtimes delivered all 48 warnings once with one simulated provider read and zero lock or quota timeouts. Each burst starts with 5,000 retained sessions and a 1,400 ms simulated read. The slow-copy fixture adds 22 ms per recovery read. A separate Windows CLI test charges startup against the process budget and checks a second invocation from a changed project folder.

The overload fixture deliberately stalls each final writer for 22 ms while it holds the lock. The read plus 48 serial stalls alone take at least 2,456 ms. Missed advisories arrived once on the next eligible simulated callback without another read or duplicate debit. This is a recovery test, outside the two on-time pass criteria.

- 343 functional passes, 114 incident checks and 27 stress passes per run. The two Unix executable and launcher tests were skipped on Windows.
- All 57 injected mutations detected. The suite covers stale and abandoned readers, ownership theft, policy changes during reads, account and generation rechecks, lost output, retry, late commits and repeated identities.
- 389 isolated quota scenarios and 168 forecast histories. Device handoff covered 160 ledgers, 960 merge orders and 5,760 previews.
- The Node 24.24.0 rerun passed all 29 first-use checks including 0.9.8 upgrade and rollback. Installer tests use disposable storage. They cannot attest to the Desktop picker UI.
- The separate native-choice matrix passed 700 cases in ten time zones and 16 SQLite checks. Codex CLI 0.180.0-alpha.5.1 completed the scripted loopback question and response. The empty-profile probe listed three untrusted hooks and four enabled skills in two projects. Read-only status and all three PowerShell echo launches passed. A warning about temporary PATH aliases did not prevent use of the absolute CLI path. No hosted turn or live trust change was involved.

One 24.17.0 first-use run was blocked at 28/29. The Windows private-kit fixture took 22.5 s while other experiments were running. The disposable record showed a failed quota read 17.157 s after the accepted sample, beyond the 15 s cache. The CLI refused the next settings preview without fresh evidence. The universal private-kit case and 0.9.8 rollback passed in that same run. An isolated repeat of the failed case on Node 24.17.0 passed in 9.4 s with the same archive. This leaves a wall-clock dependency in the fixture when the host is busy. No timeout, freshness requirement or test assertion was relaxed.

### Extra Windows checks

- The Windows catalog installed and uninstalled in a clean CLI profile on Node 24.17.0. Manual invocations of all three registered handlers emitted one simulated crossing each. The targeted synthetic check reached only the chosen recipient. Reconciliation, missing Node and missing permission cases passed.
- With a read suspended, an independent writer immediately hit SQLite busy in 0.9.8. On 0.9.9 a simulated older writer could commit, the superseded result was discarded and both versions agreed on one warning and the measured debit. This fault injection does not authorize running two installations.
- The unmodified universal ZIP also ran against a local mock app-server in two fixture projects during the first-use run. Eight simultaneous launches delivered 8/8. With 48 launches, one burst delivered 45 then three, and another 48 then zero. In a more severe run the initial refresh missed its budget. After the cache interval, 46 delivered and then two on the following round. That failed the extra experiment's single-retry expectation. The final database had 48 distinct receipts, one debit and a valid recovery copy. A further simulated replay produced zero repeats. This is a real limitation of deadline-bound delivery under load.

All six ZIPs passed CRC, checksum, path, manifest, module and hook inventory checks. The Windows catalog and picker had identical plugin contents. The universal picker SHA-256 is `23131a7b5c54f6ffa4a69228ab314fdd0e00a33616b81c593b6be0e5b9a38ed8`.

## Comparison against 0.9.8

[Numeric results](benchmark-0.9.9.json) include row zero as a warm-up. The slow-copy workload has ten measured runs per build, 48 processes per run, on the same Windows host. The table uses the lower median of the run percentiles and the worst wall time across the measured runs. Wall time includes spawning and exit. The internal column counts workers at or beyond 2,200 ms and the outer column counts wall times at or beyond 3,000 ms. Those counts can overlap with errors. Writer wait excludes the time a peer spends waiting for a reservation in 0.9.9. Timing the queue alone overstates the wall-time improvement. The builds ran sequentially during a separate quota simulation. Treat these as observations under load. The diagnostic timing probes add overhead and timings vary with host activity.

| Node | Workload | Build | Wall p50 / p95 / max (ms) | Writer wait p95 (ms) | Reads | Warnings | Errors | Internal / outer late |
|---|---|---|---:|---:|---:|---:|---:|---:|
| 24.17.0 | Slow copy | 0.9.8 | 2376 / 2503 / 2690 | 2162.7 | 10 | 218/480 | 262 | 212 / 0 |
| 24.17.0 | Slow copy | 0.9.9 | 1877 / 2037 / 2159 | 397.2 | 10 | 480/480 | 0 | 0 / 0 |

All 262 baseline errors were lock timeouts. No measured 0.9.9 run repeated the read or missed an advisory in this comparison. The slowest measured 0.9.9 observation took 1,924.13 ms internally. These numbers do not guarantee a deadline under arbitrary I/O stalls.

## Reproduction

Use the [qualification prerequisites](qualification.md), including the prior rollback ZIPs and their sidecars. Use a clean checkout of the tested commit. Run one suite at a time and save `.local/qualification` before starting the next suite. The benchmark scripts create disposable instrumented copies and print the directory containing `runs.jsonl`. The 0.9.8 slow-copy test is expected to exit nonzero on a reproduction. Keep its failed rows.

```powershell
node scripts/qualify.mjs --variant=universal --require=alpha
npm run qualify -- --variant=universal --require=alpha
node --test --test-concurrency=1 --test-name-pattern='windows-x64 private picker kit' scripts/first-use.mjs
node scripts/test-native-choice-scenarios.mjs
node scripts/probe-native-choice.mjs (Get-Command codex.exe).Source
node scripts/probe-universal.mjs (Get-Command codex.exe).Source
node scripts/probe-plugin.mjs --clean --advisories --package dist/fuel-guard-0.9.9-windows.zip
node scripts/benchmark.mjs candidate --storage
node scripts/benchmark.mjs 0.9.8 --storage
```

Run the first qualification command on Node 24.17.0 and the second on 24.24.0. Supply the absolute executable for the CLI probes. The clean catalog test requires the bundled Codex executable on PATH in the disposable test process. For a focused rerun use `node --test --test-concurrency=1 test/refresh.test.mjs test/recovery.test.mjs test/stress/allowance.mjs`. See [diagnostics](diagnostics.md#concurrent-hooks-in-099) for interpreting contention, stale owners and write overruns.

## Limits and rollback

Time spent waiting for the reader, writer and commit can overlap across processes. Slow storage, process startup or a blocked OS write can still miss a deadline. The guard never schedules a new turn for a retry. A later hook can deliver a still-applicable warning without a committed receipt. If there is no later hook, there is no delivery opportunity. A successful pipe write does not prove the model read the message. A process that writes the message and then fails to commit may repeat it. A receipt that commits late stays final.

The local tests establish Windows fixture behavior. The universal target is at local alpha. Earlier catalog and picker beta results belong to a superseded build. Hosted CI, independent Desktop delivery, native macOS and Linux behavior and field reliability for this exact build remain unqualified. Stable distribution is blocked. No release, installation change or trust decision was made.

Live 0.9.8 needs no rollback. For any future trial, stop all writers and follow the [paired backup and rollback procedure](settings.md#upgrade-and-rollback). Keep the latest matching ledger and recovery file together, including any intervening use. Preserve the source identity and check all three handlers. Never combine two active installations or treat a stale backup as new spending authority.
