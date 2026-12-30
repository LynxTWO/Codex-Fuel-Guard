# Tasks

Follow [design](design.md) and [target promotion](specs/target-promotion/spec.md). Keep 0.9.0 operational. Use disposable profiles. At each milestone retain failures, verify regression fixes, update documentation and commit separately. Leave unavailable native proof open and continue independent work. No publishing, live changes or trust edits.

## 1. 0.9.1 — Reliability and per-target qualification

- [x] 1.1 Reproduce the frozen 0.9.0 baseline with one warm-up and ten serial runs. Record p50, p95, max, deadline misses, reads and recipient counts for cold, cached and delayed bursts.
- [x] 1.2 Separate refresh failures by stage and build in local summaries. Test mixed-version days, cache exclusion, 30-day retention, diagnostic expiry and redaction.
- [x] 1.3 Fix measured timeout causes and rerun the matched benchmark. Report the 1,980 ms goal separately from 2,200 and 3,000 ms deadlines. Verify stalled output, process death, recovery and 48 unique deliveries per slow burst.
- [x] 1.4 Split common checks from target checks in gates and qualification CLI. Verify explicit selection, unknown target rejection, compatibility of the unscoped aggregate and machine-readable blockers.
- [x] 1.5 Bind reviewed evidence to exact target and artifact. Test mixed maturity, missing CI, stale digests, shared and isolated defects, self-approval, 98/100 versus 99/100 and invalid dates.
- [x] 1.6 Update CI and qualification guide. Run Windows and portable suites, retain a sample four-row decision report and verify no automatic publication.

## 2. 0.9.2 — Setup and upgrades

- [x] 2.1 Guide users through prerequisites, import versus installation, active source and trust. Test missing Node, CLI changes, unlisted hooks and duplicate sources without global instructions.
- [x] 2.2 Simplify profile-relative configuration. Verify preview, cancellation, consent, readback, denied storage and prompt counts in two disposable projects.
- [x] 2.3 Rehearse upgrades from 0.9.0 and 0.9.1, interrupted activation, rollback after usage and uninstall. Compare settings, grants, ledger, recovery and unrelated plugins.
- [x] 2.4 Update picker guides and run platform fixture and regression suites. Record simulated and actual Desktop observations separately.
- [x] 2.5 Integrate the universal picker, reject relative launcher roots, bind hook diagnostics to the installed command and source, and exercise Windows rollback from the universal build to both previous pickers.
- [ ] 2.6 Collect independent Desktop results for the universal digest separately for each target.

- [x] 2.7 Record independent isolated 0.9.2 launcher evidence separately from Desktop qualification.

### 0.9.2 independent isolated results

[LynxTWO's PR #3 report](https://github.com/tuhs1985/Codex-Fuel-Guard/pull/3#issuecomment-8120227544) on 2026-12-27 covers the single v0.9.2-beta universal picker, SHA-256 `0f3a45dfc37f04b9cc00818b231953f56928f8f63cbb492dd260f3bfcaafcac5`. The tester verified both the approved and GitHub asset digests.

| Host | Node | Codex CLI | Isolated result |
|---|---|---|---|
| Apple Silicon macOS | 24.21.0 | 0.180.0-alpha.5.1 | Pass |
| Windows 11 x64 | 24.13.0 | 0.180.0-alpha.5.1 | Pass |
| Ubuntu x64 | 24.21.0 | 0.179.0-alpha.5.1 | Pass |

Two disposable app-server starts per host listed four skills and three untrusted hooks with the expected ID, commands and three-second timeout. Read-only status identified version and architecture. Synthetic echo checks rejected 9/9 relative roots and accepted 9/9 absolute roots with stdin, advisory flag and data path intact. No Desktop import, trust change, live warning, restart persistence, cross-device accounting or Linux ARM64 result. This evidence applies only to the specified digest.

The 0.9.5 readiness run closes the outstanding setup fixture work. See [first use](../../../docs/first-use-review.md) and [the evidence and limits](../../../docs/release-readiness.md). Windows fixtures covered two projects and both picker variants. Simulated submission counts do not establish real OS prompt behavior. Native independent Desktop results remain open under 2.6 and 3.8.

## 3. 0.9.3 — Local approvals and same-account reconciliation

- [x] 3.1 Define a bounded transfer format and compatibility rules. Test prior records, incompatible identity, zone, clock, policy, reset chain and malformed input.
- [x] 3.2 Implement private preview and explicit save with transactional revalidation. Verify no automatic transfer, raw record in logs or transfer of grants.
- [x] 3.3 Replay two- and three-device overlap, disjoint resets, offline gaps, stale previews, duplicate submissions, lost responses and restart. Check convergence or explicit refusal with no refund.
- [x] 3.4 Update handoff guide, verify cancellation and recovery instructions and rerun handoff, mutation and full qualification suites.
- [x] 3.5 Investigate the failed 0.9.0 confirmation and document observed evidence versus reproducible failure paths.
- [x] 3.6 Carry verified local waivers across days with exact expiry, withdrawal, scope, recovery, metering and identity tests.
- [x] 3.7 Replace temporary permission tokens with explicit desktop approval. Reject fake hook input, flags, stale decisions and cancellation. Update packaged guidance and qualify the universal build.
- [ ] 3.8 Independently verify native desktop approval, decline and timeout on each supported OS.

- [x] 3.9 Reproduce issue #5, confirm identified near-full refills conservatively, diagnose ambiguous evidence and rerun qualification.

- [x] 3.10 Keep quota alerts live during uncertain resets, require explicit daily reconciliation and qualify rare cases by simulation. See docs/validation-0.9.3.md for the 389-run packaged replay.

## 4. 0.9.4 — Predictive warnings

- [x] 4.1 Add opt-in local runway estimates. Test sample sufficiency, units, binding constraint, credit-only cases and reset horizon.
- [x] 4.2 Test invalidation on flat or stale readings, imports, reset, refill, account changes and scoped override expiry. Verify unknown instead of invented precision.
- [x] 4.3 Test optional alerts, coalescing, hysteresis, restart and quiet monitoring. Verify zero additional quota reads or model calls.
- [x] 4.4 Document limitations, backtest held-out histories and report error, false alerts and lead time. Keep alerts off by default and rerun qualification.

## 5. 0.9.5 — Worker observation

- [x] 5.1 Inspect installed schemas and reproduce runtime visibility with disposable workers. Record supported identity, context, routing and unsupported operations by client.
- [x] 5.2 Implement optional per-task reporting. Test concurrent workers, shared IDs, changed directories, absent metrics, cache accounting, retries and 132770 cumulative appearances without false context alerts.
- [x] 5.3 Exercise external 40k, 50k and 60k advisory crossings, skipped levels, overrides and restart. Verify exact recipient, delay, overshoot and no new monitoring turns.
- [x] 5.4 Test durable handoff fields and reconcile pending external jobs after lost responses. Verify no cancellation or duplicate submission.
- [x] 5.5 Prove any enabled delivery route in a disposable worker and unrelated control. Document unavailable paths, keep unproven routes disabled and rerun privacy and qualification suites.

## 5A. 0.9.6 - Remote approval feasibility

- [x] 5A.1 Compare the installed hook and app-server surfaces with the desktop authorization path. Record the evidence, trust assumptions, rejection decision and test limits in design.md.
- [x] 5A.2 Explain the desktop requirement before requesting a remote override. Document advance approval and existing remote desktop options. Keep requests separate from approvals and preserve all current denials.
- [ ] 5A.3 In disposable profiles compare physical phone and desktop requests with scripted input, worker and parent messages, pasted quotes, steering, synthetic hook input, automatic command reviews and form replies. Record only field availability and outcomes. Require zero unauthorized changes. Never use a live grant for testing.
- [x] 5A.4 Gate any remote implementation on documented host guarantees and native evidence. If unavailable, record unsupported per client and ship guidance only. Do not block unrelated platform releases on an unavailable optional route.
- [ ] 5A.5 Before enabling any supported pair, prove one deliberate owner approval, wrong account or thread rejection, denial, cancellation, timeout, concurrent edits, duplicate responses, disconnect, restart, expiry, DST, reset and issuer-only withdrawal. Verify no extra turns, lost metering or trust changes. Simulations cannot qualify human origin.

[0.9.6 evidence](../../../docs/validation-0.9.6.md) covers Windows native question transport and negative controls. The physical phone and desktop comparison in 5A.3 remains open. No client pair provides the required documented proof. 5A.5 stays closed to implementation until that prerequisite changes. Neither task blocks the guidance-only release.

## 5B. 0.9.7 — Native advisory choices

- [x] 5B.1 Test a harmless native asynchronous question on desktop and phone. Record reported display, observed reply and hook activity separately from the earlier Plan-mode experiment and any claim of human identity.
- [x] 5B.2 Generate an exact read-only temporary preference preview, present unchanged choices with a safe first option, and guide unsupported hosts to explicit desktop review. Keep permanent relaxations and reconciliation separate.
- [x] 5B.3 Bind a single outstanding async question to the observed successful tool call and the current recipient. Accept only a fresh matching structured answer at the trusted prompt hook. Recheck the ledger and consume once atomically. Never add a raw approval command.
- [x] 5B.4 Exercise negative and positive cases, including replay, stale data, competing writers, independent threads, missing output and restart. Test the installed runtime transport in isolation. Limit diagnostics to local outcomes and keep monitoring inference-free.
- [x] 5B.5 Qualify the Windows packages and universal candidate with disposable profiles. Cover upgrade and rollback from 0.9.5 and 0.9.6. Record timing, privacy, artifact identity, limitations and fallback.
- [ ] 5B.6 Separately verify a packaged candidate on a real Desktop profile with an isolated ledger and its paired phone. Confirm the original host event fields, one successful synthetic preference, rejection, cancellation and readback on each surface. Do not change the live installation or issue a live grant.

## 5C. 0.9.8 — Timed floors and reset policies

- [x] 5C.1 Implement scoped replacement, timed floors and waivers, local expiry, reset handling, metering, recovery and status.
- [x] 5C.2 Bind the full change to native and desktop review, surface displaced terms and update skill and ledger guidance.
- [x] 5C.3 Exercise overlap, expiry, resets, restart, scope, concurrency and stale approvals offline.
- [x] 5C.4 Qualify Windows and universal packages including rollback from 0.9.7 and record evidence and limitations.
- [ ] 5C.5 Verify paired Desktop and phone behavior on an isolated 0.9.8 profile. Keep the live profile untouched during this check. Follow the [field procedure](../../../docs/validation-0.9.8.md#open-field-check-5c5).

**Live evidence, 2026-12-29 — passed on the upgraded Windows profile.** The user selected “Apply and stop at weekly reset” in the native confirmation for a shared 4% floor through 18:00 America/New_York (23:00 UTC). The hook reported success. Read-only Fuel Status matched the applied receipt to policy revision 3 and showed one shared floor with the correct expiry and stop policy. The previous midnight grant and overlapping waiver were both gone. Recorded usage was unchanged. A subsequent read confirmed the same policy.

**Live phone approval, 2026-12-29 — passed.** The user confirmed they answered the second native prompt on their phone and selected “Apply and stop at weekly reset”. Fuel Status matched the applied receipt to policy revision 4 on the Windows profile. One shared 3% floor replaced the 4% floor, with expiry at 18:00 America/New_York (23:00 UTC) or the weekly reset, whichever comes first. Usage was preserved. A second read confirmed the policy. Device attribution comes from the user. The receipt verifies the change and does not identify the device.

Keep 5C.5 open for the isolated paired-device procedure. The live phone approval covers one selection. It leaves choice visibility and cancellation on both surfaces, omitted-time replacement, sibling scope and restart persistence to verify. Actual expiry at the deadline remains unobserved. Reset edge cases remain covered by simulation.

## 5D. 0.9.9 — Windows database contention

- [x] 5D.1 Add regression fixtures for a blocked reader, shared refresh, competing edits, owner death, late results and unchanged budgets.
- [x] 5D.2 Move provider I/O outside the accounting writer, fence refresh ownership and reduce contention while preserving durable receipts, accounting and policy validation.
- [x] 5D.3 Separate wait and deadline diagnostics, exercise slow storage and lost output, and gate repeated warnings and contention regressions in qualification.
- [x] 5D.4 Run the complete qualification battery on the candidate, compare against 0.9.8 and document measurements, limitations, packaging and rollback. Keep live 0.9.8 untouched.

[0.9.9 Windows validation and limits](../../../docs/validation-0.9.9.md) cover both Node runtimes, 48-way delivery, overloaded receipt retries, the failed fixture and the local rerun. The [measured comparison](../../../docs/benchmark-0.9.9.json) retains warm-up and error rows. Live 0.9.8 remained in place during qualification. Hosted CI and independent Desktop qualification remain open.

### 0.9.9 audit follow-up

- [x] 5D.5 Reproduce all four audit failures with durable automated regression cases and verify the controls before applying fixes.
- [x] 5D.6 Preserve observed usage across late publication and reset without extending policy or warning freshness.
- [x] 5D.7 Restore one daily warning after an effective temporary extension ends, covering idle and scoped recipients.
- [x] 5D.8 Preserve eligible quota crossings through partial recovery, configuration changes and lost output without replay to already warned recipients.
- [x] 5D.9 Detect missing refresh metrics when both writers are unavailable and block incomplete field evidence.
- [x] 5D.10 Requalify the corrected universal candidate with disposable profiles, repeat the independent audit, record limitations and keep live 0.9.8 and trust unchanged.

The [audit follow-up](../../../docs/validation-0.9.9-audit.md) supersedes the earlier 0.9.9 digest. Both clean Windows runs passed local alpha. The [measurements](../../../docs/benchmark-0.9.9-audit.json) retain one late Windows PowerShell burst and the successful repeats. The separate recovery-copy repeat risk remains open. Neither observation is evidence of native Desktop delivery.

### 0.9.9 Windows Desktop upgrade · 2026-12-30

The maintainer upgraded directly from 0.9.8 and reported trusting the hooks. All 31 installed files matched the corrected universal picker from `7c772e1`. Only 0.9.9 remained cached at this source. The daily ledger retained its baseline, reset, prior consumption and 15-point limit. Warning thresholds remained 20%, 10% and 5%, with a five-credit step. Recovery was backed up.

Profile-wide execution records matched the installed source and version for SessionStart at 06:37:23 UTC, UserPromptSubmit at 06:37:47 UTC and PostToolUse at 06:38:35 UTC. SessionStart was observed outside the continuing review chat. All three saved trust decisions were recorded. Independent live trust enumeration remained unverified because the sandbox app-server failed to start. After a sandbox storage-open failure, read-only Windows Fuel Doctor reported healthy monitoring, fresh weekly and credit coverage, seven successful refreshes in seven attempts and zero missed writes.

This is maintainer upgrade evidence only. Independent Desktop warning receipt, restart persistence on this revision and the multi-day field reliability gate remain open.

## 6. 1.0.0 — Selective stable release

- [ ] 6.1 Freeze clean source, verify applicable CI, package manifests, permissions, notices and checksums. Rebuild and compare each proposed artifact independently.
- [ ] 6.2 Prepare target kits with rollback, privacy and independent review forms. Verify exact picker bytes and separate catalog eligibility.
- [x] 6.3 Assess Windows x64 against the checklist below and retain the signed-off decision or explicit blockers.
- [x] 6.4 Assess macOS arm64 separately, including executable permissions, quarantine and native launch. Record reviewed results or blockers.
- [x] 6.5 Assess Linux x64 separately, including GUI availability, launcher and mount permissions. Record reviewed results or blockers.
- [x] 6.6 Assess Linux arm64 independently of x64. Record reviewed native results or blockers.
- [x] 6.7 Rehearse withdrawal, selective requalification and rollback. Confirm shared failures block all affected targets and changed hashes lose prior approval.
- [ ] 6.8 Generate the public matrix, known issues and release notes. Test stable asset filtering and fail closed when no target qualifies. Obtain explicit maintainer sign-off for each stable artifact before recommending release.

### Readiness checkpoint

[Target assessment and rehearsal](../../../docs/release-readiness.md) records the blockers on each target. The local tooling rebuilds, checksums, generates private review supplements and withholds unsupported assets. The 0.9.5 rehearsal grants no stable credit. Recreate all kits from the exact frozen 1.0.0 candidate and verify CI, native evidence, issue review, fallback and maintainer approval before distribution.

### Native checklist for each proposed stable artifact

Use the [Desktop checklist](../../../docs/beta-checklist.md) and [evidence form](../../../docs/beta-evidence.md). Require independent native installation, trust and execution of all three hooks, four skills, settings, quota comparison, permissions, second project, restart, upgrade, paired rollback and removal. Verify ordinary and persistent synthetic warning receipt, duplicate suppression, extension request and decision separately. Require at least 100 normal refreshes over two or more active local dates, at least 99% success, no current outage and zero missed writes. Do not manufacture traffic. A documented blocker completes only the assessment, never the missing proof. Carry outstanding target evidence forward explicitly.

## 7. 1.0.1 — Public distribution

- [ ] 7.1 Verify at least one published stable target, its checksum, support matrix and rollback instructions. Block submissions if none qualify.
- [ ] 7.2 Recheck OpenAI Community Plugins, Codex Marketplace and CodexStacks against current hook, licensing, installer and update rules. Record dated sources and a decision per channel.
- [ ] 7.3 Prepare Chaosbrand Workshop listing copy, MIT license link, gauge artwork, accessible captions and screenshots with synthetic data. Explain advisory limits, privacy, Node prerequisites and global hook permissions.
- [ ] 7.4 Test the listing links and first-use guide from an isolated profile. Cover checksum verification, install, trust, configuration, diagnostics, upgrade, rollback and uninstall.
- [ ] 7.5 Present each eligible submission for owner approval. Obtain separate consent for any contributor agreement. Submit only approved material and record links, responses or blockers. Distinguish submission from acceptance.
- [ ] 7.6 Assign a maintenance owner and support route. Recheck listings at each release and rehearse correction or removal after a target withdrawal, including fallback and follow-up verification.
