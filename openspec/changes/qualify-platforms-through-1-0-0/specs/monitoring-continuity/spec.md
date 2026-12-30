# Spec Delta

## Purpose

Keep the local warning path observable and the daily ledger intact across upgrades.

## ADDED Requirements

### Requirement: Comparable reliability

Doctor SHALL distinguish actual reads, cached callbacks, lost writes and outages by build and local day. Detailed timings MUST be opt-in, bounded, expiring, local and excluded from support exports. Existing delivery budgets and durable accounting SHALL be preserved.

#### Scenario: Timeout then recovery
- **WHEN** a transient read fails while prior coverage is usable and the next succeeds
- **THEN** count both attempts and one failure without repeated notifications or synthetic retries

#### Scenario: Build transition
- **WHEN** a profile upgrades mid-day
- **THEN** prior usage is retained but earlier refreshes cannot qualify the new build

### Requirement: Guided upgrade

Setup SHALL identify the active source, prerequisites, storage access, recorded trust, live listing and observed execution separately. Configuration SHALL require explicit consent and verifiable readback. Upgrade and rollback MUST preserve settings, actual usage, valid overrides and unrelated plugins.

#### Scenario: No live enumeration
- **WHEN** the CLI cannot list a Desktop source that executed recently
- **THEN** report unverified live trust and actual activity without requesting repeated approvals

#### Scenario: Interrupted switch
- **WHEN** activation fails after intervening usage
- **THEN** preserve the latest matched ledger and recovery pair and prevent a stale refund

#### Scenario: Cancelled configuration
- **WHEN** a user declines a settings preview
- **THEN** no policy or ledger changes occur

### Requirement: User control of temporary spending
A temporary advisory change MUST require an explicit user decision through the desktop dialog or the matched native choice described below. Neither route requires pasting a confirmation. The plugin MUST deny missing or stale approval and SHALL continue usage accounting through a waiver.

#### Scenario: Agent proposes a change
- **WHEN** a worker, script or prompt supplies an approval string or command flag
- **THEN** it cannot authorize a temporary grant, waiver or revocation

#### Scenario: User approves multiple days
- **WHEN** the same verified account begins work on another local day before the approved expiry
- **THEN** preserve scope, issuer and absolute expiry, start the new day's normal metering and retain quota warnings

#### Scenario: Withdrawal or expiry
- **WHEN** the issuer withdraws with approval or the expiry instant arrives
- **THEN** resume ordinary pacing with all usage retained and respect any other applicable grants

### Requirement: Independent approval from a phone
Fuel Guard MUST treat mobile chat as a request only. A remote decision SHALL NOT be classified as independently verified unless the host provides verifiable human approval of the exact temporary change. The 0.9.7 trusted-client preference is a separate advisory path. Ordinary monitoring MUST continue without changing permissions.

#### Scenario: Unverified or automated response
- **WHEN** a prompt, worker, steering input, script, paired client, generic approval or simulated form response claims consent
- **THEN** leave policy unchanged, explain the desktop fallback once and never treat a copied code as authorization

#### Scenario: A future qualified host delivers a decision
- **WHEN** the owner explicitly accepts a fresh fixed summary through a qualified trusted surface
- **THEN** verify origin, request identity, issuer, account, profile, thread, scope, action, amount, expiry and unchanged accounting and policy evidence before committing exactly once
- **AND** preserve metering, alerts, independent spending limits and issuer-only withdrawal

#### Scenario: Lost, duplicated or obsolete decision
- **WHEN** approval is absent, denied, cancelled, expired, replayed, redirected or stale after a concurrent change, restart or reset
- **THEN** make no additional edit, retain usage and require a fresh review for any new change

### Requirement: Native advisory preference selection

Fuel Guard SHALL allow a supported native question to select one clearly described temporary advisory change under the normal trusted-client assumption. This channel SHALL NOT claim independent human verification, weaken external spending rules or relax permanent policy.

#### Scenario: Exact native choice
- **WHEN** the main recipient's trusted hooks observe a successful, exact, single-question invocation and a timely matching structured selection for an unchanged proposal
- **THEN** revalidate its complete scope, account, profile, issuer and ledger evidence under the writer lock, apply at most once and continue all metering and quota alerts
- **AND** keep the first choice neutral and require no copied code or decision flag

#### Scenario: Missing or altered evidence
- **WHEN** an answer is missing, denied, cancelled, ambiguous, misrouted, expired, duplicated or stale, or the command, question or answer shape is unsupported
- **THEN** make no additional policy change, prevent stale reuse and direct the user to check status before considering a new request
- **AND** keep original desktop review available without launching an automatic fallback

#### Scenario: Advisory scope only
- **WHEN** a worker, quoted or pasted message, tool output alone, unrelated form, generic permission response or automated review claims consent
- **THEN** reject it as a decision and never use it to raise permanent limits, change trust or reconcile usage
- **AND** exclude raw questions and answers from durable diagnostics and exports

### Requirement: Timed and reset-aware pacing

The plugin SHALL replace prior policy in the selected scope atomically with an explicitly reviewed floor, daily grant or waiver. A fresh request MUST default to local midnight and stop at confirmed weekly reset unless explicitly specified otherwise.

#### Scenario: Replacing a shared deadline
- **WHEN** a shared 18:00 waiver is replaced with a floor without an expiry
- **THEN** display the displaced terms and the new local midnight, apply once across recipients, and prevent the old terms from returning on restart, removal or expiry
- **AND** preserve unrelated thread policy and independently binding instructions

#### Scenario: Weekly allowance changes
- **WHEN** a timed floor or waiver spans a weekly reset
- **THEN** suspend on uncertainty and on confirmation stop by default, continue only on explicit selection, or end and request one new decision for ask mode
- **AND** preserve measured consumption, quota warnings and the original absolute deadline without inferring new authority

#### Scenario: Expiry and status
- **WHEN** the deadline is reached even across a DST transition or process restart
- **THEN** show the remaining applicable policy and metered usage without a new turn, preserving independent limits and treating superseded ledger copies as history

### Requirement: Continuity across publication and policy boundaries
The guard SHALL account for each accepted observation in its original period once. Authorization and delivery MUST respect the current clock, scope and recipient. A later loss of coverage MUST NOT imply recovered spending authority.

#### Scenario: A writer spans a weekly reset
- **WHEN** an identified reading drops from 80 to 68 before reset, publication finishes after reset and a new window reads 99 on the same day
- **THEN** retain 13 points used and 2 left of 15 without extending an expired policy or delivering stale quota advice

#### Scenario: A temporary policy returns to an exhausted daily allowance
- **WHEN** a reviewed floor relieves an exhausted recipient and then expires or ends on reset
- **THEN** return the applicable daily guidance once at the next eligible boundary, including for an idle recipient, without disturbing other scopes or initiating a turn

#### Scenario: Partial recovery after a steep drop
- **WHEN** a weekly or five-hour reading drops from 50 to 4 and then recovers to 9 while another recipient missed the crossing
- **THEN** offer the applicable 10 percent warning once to that recipient, preserve the first recipient's stronger receipt and retain hysteresis across restart, policy edits and failed output

#### Scenario: Both writers busy
- **WHEN** an attempted refresh cannot publish and its metric cannot be written
- **THEN** preserve evidence of incomplete history across normal recovery and restart when independent storage is writable, without claiming full success or blocking monitoring

### Requirement: Corroborated small early weekly refill
The guard SHALL recover a verified refill from 98 or 99 percent to full before the prior deadline, preserving all measured spending. Fuel Doctor SHALL distinguish insufficient evidence from a failed read.

#### Scenario: Overnight continuation
- **WHEN** two eligible full samples confirm the same new reset and the next work day starts at 95 percent
- **THEN** the new day starts from 95 without a refund or carry from yesterday

#### Scenario: Uncertain transition
- **WHEN** evidence is incomplete, conflicting or the account changes
- **THEN** the old candidate cannot grant a reset and ordinary accounting requires independent valid evidence

### Requirement: Provisional daily accounting

The guard SHALL continue reporting fresh identified weekly readings and threshold crossings while withholding uncertain daily headroom. Deterministic offline provider replays SHALL qualify rare reset cases without requiring natural crossings.

#### Scenario: Ambiguous or corroborated early refill
- **WHEN** a plausible later weekly expiry appears before the prior deadline
- **THEN** retain observed usage, mark the affected day provisional even after corroboration, and expose no numeric daily floor or remaining budget

#### Scenario: User reconciles observed usage
- **WHEN** the user approves a current same-account total in a local dialog
- **THEN** reject refunds and changed evidence, resume tracking from the approved observation and keep the day out of portable transfers

### Requirement: Bounded concurrent refresh

A stale profile SHALL elect one bounded account reader without holding the accounting writer during provider I/O. Peer hooks MUST respect their own deadline, share fresh results and preserve independent recipient decisions. Hooks SHALL retain existing timeout, durability, trust and metering rules.

#### Scenario: Concurrent observations and edits
- **WHEN** a read is pending and independent policy, recovery or recipient changes commit
- **THEN** other writers can progress, the owner revalidates the current state and a superseded response cannot replace newer evidence
- **AND** no duplicate submission, approval or receipt is introduced

#### Scenario: Abandoned owner
- **WHEN** a reader dies, stalls or loses its reservation
- **THEN** a later eligible hook can take over within a bounded interval and a displaced owner cannot publish, acknowledge or clear the replacement

#### Scenario: Process clock skew and startup
- **WHEN** a peer is up to one Windows timer tick behind a new reader
- **THEN** that peer MUST respect the live reservation without extending its expiry or the hook deadline
- **AND** readiness checks MUST include concurrent Windows command-line hooks that charge startup time, change project folders and replay without duplicate receipts

#### Scenario: Windows recovery handoff
- **WHEN** a peer sees an expired reservation or a busy schema while the receipt transaction is still writing
- **THEN** it MUST check with the writer before opening the recovery file
- **AND** a missing or changed recovery copy MUST trigger full validation under lock before using any balance

#### Scenario: Slow storage and observation deadlines
- **WHEN** 48 hooks share a slow refresh with 5,000 retained sessions
- **THEN** the existing burst gate requires one refresh and one warning per eligible recipient within the original deadlines
- **AND** separate injected overload tests distinguish lock retries, reader wait, expired budget and delivery failure, preserve usage and verify deferred warnings on retry
- **AND** CI diagnostics exclude payloads, profile paths, identities and balances and detailed local timings remain opt-in
