# Design

## Context

[0.9.0](../../../docs/validation-0.9.0.md) is a published prerelease. The qualification runner currently reduces all missing targets to one RC decision. Its beta prerequisites include Windows-specific checks. Current reliability history can span an upgrade. Existing handoff is manual, local and restricted to compatible accounts and periods. See the [proposal](proposal.md).

## Goals / Non-Goals

Keep normal monitoring inference-free. Improve readiness independently for Windows x64, macOS arm64, Linux x64 and Linux arm64. Protect durable usage, permissions and explicit user decisions. Exclude cloud sync, account switching, new daemons, automatic purchases, forced pauses, automatic worker interruption and automated publication.

## Decisions

### 0.9.1 — Establish comparable measurements and separate release decisions

Start with the [0.8.9 benchmark](../../../docs/validation-0.8.9.md). Compare frozen 0.9.0 with each proposed fix on the same host and storage. Measure startup, discovery, RPC, lock wait, database work, recovery, delivery and total separately. Preserve the 2,200 ms hook budget and 3,000 ms outer timeout. Investigate missed 1,980 ms p95 margin as a performance goal. Never buy margin by dropping a receipt, skipping revalidation or extending deadlines. Track real refresh attempts by build and local date. If an exact artifact cannot be established, use an isolated clean measurement profile with reviewer-verified installation and reject mixed history.

Extend scripts/gates.mjs and scripts/qualify.mjs with an explicit target selector and a complete result matrix. Keep the unscoped all-target check conservative for existing automation. From 0.9.1 apply the [release qualification](../qualify-release-regressions/specs/release-qualification/spec.md) and [Desktop](../prepare-0-9-0-desktop-qualification/specs/desktop-readiness/spec.md) evidence rules to each selected target. Never relabel historical binaries. Separate shared regression checks from OS-specific packaging, first use and rollback tests. A Windows-only harness cannot qualify or veto a Mac artifact by itself.

| Highest eligible label | Required evidence, cumulative |
| --- | --- |
| Experimental | Identified artifact and limitations. Missing or failed safety checks withhold distribution. |
| Beta | Shared incident, stress, handoff and mutation suites pass. Target archive audit, checksum, launcher, first use, upgrade, reset and rollback fixtures pass. Explicitly label simulations. |
| RC | Clean frozen revision, applicable CI green, exact native Desktop checklist independently reviewed, field gate passed, no unresolved critical defect affecting target. |
| Stable | RC plus explicit maintainer sign-off on support scope, evidence, known issues and tested rollback for this exact artifact. |

A missing artifact is unavailable. Report blockers separately from maturity. Retain evidence per version, OS, architecture, artifact variant and SHA-256. Never borrow a picker result for a catalog or a bundled runtime. Unknown defect scope blocks all until triage. Missing Mac hardware alone cannot block Windows. One reviewer independent of implementation may cover several systems with separate records. Do not count the author's Windows smoke test as independent review.

### 0.9.2 — Make first use reversible

Keep the external Node 24 and SQLite prerequisite until a bundled option passes its separate native gate. Prefer installed profile resolution over hardcoded version paths. Guide the user through prerequisite checks, import, enablement, trust, preview and readback. A missing live listing is inconclusive. Provide one actionable fallback when a sandbox blocks storage. Never require global instructions, new blanket permissions or silent trust. Quiesce writers before a paired backup and verify recovery before switching.

### 0.9.3 small early refills

[Issue 5](https://github.com/tuhs1985/Codex-Fuel-Guard/issues/5) showed a blind spot at the top of the weekly range. Keep the ordinary three-point and twenty-point tests. For a verified 98% or 99% opening only, require repeated exact 100% observations of the same identified weekly bucket and plausible new reset, separated by 15 seconds to one hour. Never infer a refill from a decline. Keep blocked evidence distinct from reader failures. Use the ordinary early-reset accounting and preserve daily minima, carry and policy. No manual balance injection.

### 0.9.3 waiver authorization

A request can come from an agent. Only an affirmative local desktop decision on a fixed summary can authorize a temporary policy change. Deny on timeout, headless operation, drift or missing evidence. No prompt text, transport checksum, CLI switch or worker message is approval. Keep the UI outside hooks and SQLite transactions. Revalidate scope, issuer, account, date, policy revision, reset, expiry and relevant balances before the atomic save. Continue accounting at midnight and carry only still-active waivers for the same verified account and time zone. Absolute UTC expiry is exclusive, including across DST. Retain only local evidence and never export waivers. Protect against agent commands through supported interfaces. A same-user process with arbitrary file writes or desktop control is outside this trust boundary.

### 0.9.3 — Reconcile without a server

Extend the [private handoff](../../../docs/device-handoff.md) with a versioned, bounded record and a local preview of matching periods, overlap and gaps. Compare compatible cumulative observations per reset interval. Preserve the earliest verified opening balance and lowest verified remainder within a common interval. Sum only disjoint verified periods. Require a fresh account reading and matching identity, local date, zone, policy and reset chain. Reject ambiguous or divergent histories rather than choosing the larger budget. Revalidate under the writer lock before an idempotent save. Keep grants and waivers local. No background cross-device communication.

### 0.9.4 — Estimate shared runway

Task 4.1 starts with a pure calculator in `src/forecast.mjs`. Its caller must explicitly enable calculation and supply up to 64 samples per constraint. Each sample uses a millisecond timestamp, a stable period key, the earliest applicable expiry in milliseconds and the directly observed value. Only credits allow an absent horizon (null) and require decimal strings. Other series use integer percentage points. Daily headroom must already reflect the recipient's policy. Omit unknown, provisional and waived headroom. The calculator rejects a gap or sample age over 90 seconds. It subtracts elapsed time from both estimates, rounds outward in minutes and rejects a range extending beyond the horizon. Binding order uses the earliest lower bound with ties in daily, weekly, five-hour and credit order. The 0.9.4 hook now retains those observations only when enabled, using the existing SQLite transaction and shared read. Status mode is silent. Alert mode requires the whole range to be at most ten minutes. Reset or two distinct fresh lower bounds of at least 15 minutes rearm an alert. See [the simulations and limits](../../../docs/validation-0.9.4.md).

Opt in separately. Begin with three or more distinct fresh readings over at least two minutes in one verified period with two decreases. Compare recent and full-span rates, report a rounded range of remaining headroom divided by positive rate. Evaluate daily points, weekly and five-hour windows separately. Only forecast credits from direct balance observations when applicable. Never add unlike units or extend an estimate past reset. Suppress insufficient or discontinuous series. Backtest error, false alerts and lead time against held-out synthetic histories before enabling any alert. Coalesce state changes with existing warnings and preserve exact thresholds and user overrides.

### 0.9.5 — Observe workers externally

Verify the installed runtime schema, event scope and identity in disposable sessions first. Use attributable runtime events only. If hooks expose no cross-worker visibility, report unavailable and allow explicit supervisor-provided native event records for offline reporting. Avoid building a second orchestration service. Use the latest request input as a labeled proxy only when validated. Keep cumulative appearances separate. Deliver advisory requests only through proven recipient-bound existing boundaries. Diagnostic events alone confer no blocking authority. Preserve parent decisions, reconcile external operations by native ID and never resubmit on timeout.

### 0.9.6 - Phone requests and independent approval

**Decision for the tested build: desktop approval only.** A person can request a change from a phone. A request conveys intent to review. It cannot change the ledger. Do not launch a blocking desktop prompt from a hook. Explain where approval is required before requesting it. The existing 0.9.3 decision boundary remains in force. No daemon, external relay, permission expansion, recurring model call or pasted secret.

**Evidence, Windows CLI 0.180.0-alpha.5.1, 2026-12-29.** Generated the experimental app-server JSON schema in an empty profile. Compare the [remote workflow](https://developers.openai.com/blog/mastering-codex-remote-for-engineering), [hook contract](https://developers.openai.com/codex/hooks) and [app-server input methods](https://developers.openai.com/codex/app-server).

- A client can supply turn input, message IDs and metadata. TurnStartParams.turnTrigger is optional caller classification. TurnSteerParams accepts input for an existing turn. UserPromptSubmit does not document a verifiable human decision. No claim is made that steering fires that hook or that all mobile clients emit identical events.
- Remote client inventory establishes pairing. ToolRequestUserInputResponse returns answers. McpServerElicitationRequestResponse returns an action, content and optional metadata. AttestationGenerateResponse supplies an opaque client token. None establishes a supported plugin-verifiable link between a particular person, the displayed policy and a single approval. Generic command permission, including automated approval, cannot grant a budget.
- In 0.9.5 requestPolicy obtains a desktop decision outside the writer lock. commitDecision checks the preview again before saving. confirmPolicy retires temporary chat commands. Nine isolated tests passed across sandbox, multiday and early-reset suites, including retired prompts, scope, stale decisions and withdrawal. These tests do not establish phone provenance. The local boundary assumes agents cannot arbitrarily modify plugin state or operate the approval UI as the user.

**Native prompt experiment, 0.9.6.** The [isolated Windows probe](../../../docs/validation-0.9.6.md) used the installed app-server and a loopback model fixture. Default mode listed the tool but rejected the call. In Plan mode, a scripted client returned a harmless choice without a human. The fixture saw the choice as tool output. Both that case and interruption without a reply produced one resolved event. Resolution cannot be used as approval. Separate steering accepted text. No human origin was established. The production client continues to decline server requests. All iOS and Android combinations with Windows, macOS and Linux remain unsupported for spending approval. The skill explains the desktop requirement before making a request and provides a read-only preview for somebody away. This is agent guidance, with no attempt to infer the device.

**Smallest conditional route.** Prefer a supported host-owned phone confirmation surface that presents a fixed summary and delivers its decision directly to a protected verifier. Require a documented guarantee against synthetic client replies, auto-approval, delegation and replay. Bind one expiring request to action, exact value and resulting floor, scope, requesting thread and issuer, verified account and profile, build, local day and zone, reset, policy revision, relevant balances and UTC expiry. Show the local equivalent. Revalidate under the writer lock and consume the request atomically with the edit. On an ambiguous response inspect committed state. Never retry a grant automatically. Keep decisions local and omit secrets and raw prompts from diagnostics.

If the host cannot provide this boundary, keep phone requests advisory. Use a bounded waiver approved at the desktop before leaving, or have the owner operate the original dialog through an already trusted remote desktop. Neither qualifies as native mobile approval. Persistent limit changes and reconciliation stay desktop-only.

### 0.9.8 — Timed pacing and weekly resets

The 0.9.7 live check saw the actual keep and apply receipts in the main chat. An earlier waiver ending at 18:00 remained alongside the approved floor through midnight. This is evidence for the conflict and the popup path, not paired-device qualification.

Use a single effective temporary policy per shared scope or issuing thread. One explicit decision retires old terms in that scope, including overlapping legacy grants and waivers. State the old terms, new deadline in local and UTC time, and reset choice on the same review. An omitted end means the next midnight in the user's local calendar. Require a resolved UTC instant for a custom end. Allow a floor or waiver to span local dates. Daily totals stay day-bound. Keep issuer-only removal and isolate sibling threads. Allow an explicitly reviewed new shared policy to replace the prior shared policy across main chats. Never resurrect superseded terms. Bind replacements and reset changes to the existing single-use transaction.

Stop on a confirmed weekly reset by default. Explicit continue retains the absolute floor or unrestricted pacing until expiry. Preserve prior consumption and compare the current week's low against that floor. Ask ends the policy and emits one request for a fresh decision to the issuer at an existing boundary. An uncertain reset suspends use without another grant. Keep independent quota monitoring active. Avoid guessing consumption, replaying prompts, exporting local policy or scheduling turns. Preserve recovery and invalidate affected estimates. A legacy override without a reset selection defaults to stop.

Fuel Status governs active plugin preferences. A historical ledger entry cannot restore an expired or superseded plugin policy. Preserve independent direct user limits, task permissions and accounting records. No edits to active profiles, trust or user instructions during qualification.

### 0.9.7 — Native advisory choices

The owner accepts the normal Codex client as an additional check for temporary advisory preferences. This is distinct from the independent proof evaluated in 0.9.6. That stronger guarantee remains unavailable. A popup never changes provider limits, grants tool permissions, overrides a separate user spending instruction or authorizes a purchase. An operator able to synthesize both trusted hook invocations or alter local storage is outside the trust model.

Use the asynchronous question available in ordinary chats when supported. It differs from the experimental Plan-mode question. Keep standard desktop review available on explicit request. No automatic second prompt after a declined, expired or uncertain decision. Use the desktop path for persistent limit relaxations and provisional corrections. Ordinary message text, an agent reporting a click, a generic permission result, a copied code and a question without a matching invocation are insufficient.

Generate a read-only proposal for one temporary total, floor, waiver, revoke or withdrawal. Include scope, effect, expiry and a short freshness reference. Ask one unchanged question with the safe choice first. Bind only an observed successful PostToolUse of that exact async question to the main recipient and tool-call ID. A matching UserPromptSubmit answer can select the proposed preference once, within five minutes. Revalidate host profile, build, issuer, date, time zone, weekly reset, account, balances and policy revision under the existing writer lock. Commit consumption with any edit before acknowledging. Do not retain raw prompts, transcripts, tool results or user replies. Never use a worker, model-supplied answer parameter, background polling, additional daemon or continuous notifications.

Verify display and hook timing separately from field-level and end-to-end verification. If a host omits a needed field, leave policy unchanged. Use synthetic accounts in local tests, report actual platform coverage separately, and keep live install and trust unchanged. Do not infer independent human origin from a successful round trip.

### 0.9.9 — Bounded refresh ownership and Windows contention

[Windows CI attempt 1](https://github.com/tuhs1985/Codex-Fuel-Guard/actions/runs/52551018485/attempts/1) reported 24 lock timeouts under 48 simultaneous hooks. Ten functional failures reached the second acquisition, which can also signal exhausted budget without a busy retry. The same revision passed on rerun. Neither run identifies the original source of the stalls.

Reserve one refresh per local store in a short transaction. Release the accounting writer before launching the bounded provider read. Waiters must yield without holding the writer or consuming a stale cache entry. After the read, verify ownership and freshness under lock and rebuild from current storage, including recovery, policy and recipient state. Reject displaced results. Use a bounded recovery path after owner death and fence late completions. Preserve the observation timestamp and all clock, reset, local-day and configuration invalidations.

Keep the 2,200 ms internal and 3,000 ms host limits, single-reader behavior, output rollback, durable accounting and existing approval semantics. Minimize serialized work during bursts. A stalled disk can outlast any fixed budget. Test recovery at the next eligible boundary under overload and never classify deferred output as on-time success. Measure writer wait, refresh wait, commit and deadline failures with allowlisted, bounded diagnostics. Preserve the existing opt-in for detailed local timing.

A repeated Windows stress run exposed a second race. Peers with an expired reservation could pre-open the recovery copy while its owner was still committing a daily receipt. Require a writer check before opening a copy when ownership is expired or uncertain. Start the short receipt guard after migration and initial checkpoint work, bounded by the original reservation. Verify a prepared copy against current accounting and file identity under lock. A missing, changed or unverified copy follows full recovery validation.

A Windows peer saw 1,901 ms remaining on a newly issued 1,900 ms reservation. Allow one timer tick of cross-process skew only when checking whether the issue time is plausible. The stored expiry and the monotonic process deadline remain unchanged. Measure process startup separately. The CLI can have less time left than an in-process test when many Node processes start together.

### 0.9.9 — Accounting and warning audit

Use the accepted sample time for its debit and epoch. Check authorization, expiry, stale warnings and current policy at delivery time. Keep account, generation and recovery checks ahead of accounting. Never apply the last sample again on cache hits across a reset or midnight.

Retire a recipient's daily warning receipt when a reviewed decision actually restores headroom above that band, including an idle recipient. Keep unrelated receipts. Preserve the strongest eligible undelivered quota crossing by window, threshold and recipient. Coalesce each drop into one warning, and let stronger receipts cover weaker crossings on recovery. Preserve old receipts on upgrade.

When publication fails after a read and both SQLite writers are unavailable, leave a bounded build and local-date indication of incomplete refresh history independently of the databases. Surface uncertainty through diagnostics and prevent these statistics from qualifying a release. Keep the advisory path independent of diagnostic writes.

### 1.0.0 — Release only the qualified subset

Freeze one reviewed source revision and immutable assets. Emit the support matrix in the release notes, kits and diagnostics. A stable release needs at least one approved stable target. Keep other artifacts on explicitly separate prereleases. Publish only on a separate user instruction. Revoke affected eligibility immediately when evidence is invalidated and retain a known-good rollback path.

### 1.0.1 — Public distribution

Start after at least one 1.0.0 target is signed off and published. Link to the exact approved GitHub release, checksum and platform matrix. Listing work alone needs no rebuilt ZIP. A new binary, repack or installation path needs its own applicable qualification before recommendation.

Recheck the [channel review](../../../docs/channels.md) against current rules. Prioritize OpenAI Community Plugins if lifecycle hooks qualify. Evaluate Codex Marketplace and CodexStacks separately for discovery. Distinguish the OpenAI public directory from the community repository. Skip incompatible channels and retain all three hooks. Review installer ownership, update behavior and permissions before recommending any third-party installer.

Keep a dated record of policy links, eligibility, submission approval, review outcomes and public URLs. Obtain separate authorization before external contact, agreement acceptance or submission. Track each listing against supported artifacts and withdraw obsolete claims when support changes.

## Risks / Trade-offs

- Sparse telemetry → show unknown and keep absolute warnings available.
- Shared code defects → quarantine every affected artifact and repeat review on corrected hashes.
- Offline overlap or lost responses → retain private records, reject uncertainty and reconcile before retry.
- Idle hooks and long model calls → disclose boundary delay and possible overshoot. Never promise a hard spending cap.
- Limited tester availability → leave absent evidence open and continue unrelated work.

## Migration Plan

Keep 0.9.0 installed during development. Use disposable profiles and synthetic fixtures. Migrate versioned state transactionally after validating the current ledger and recovery pair. Keep prior readers safe by isolating optional state. On rollback preserve the latest matched pair, reconcile subsequent spending, and withhold an uncertain balance until verified. Never restore a stale budget or rewrite hook trust. Require separate approval for live changes.

### Sparse observations in 0.9.3

Keep the accepted weekly anchor separate from a fresh displaced reading. Use the latter for alerts without rearming on tentative rises. Track observed usage through the gap. Even corroboration cannot reveal spend before the first refill sample. Withhold daily headroom until explicit local reconciliation or a new day with a verified opening. Accept deterministic provider simulations in place of collecting rare live crossings. Native installation and hook execution retain their own gates.
