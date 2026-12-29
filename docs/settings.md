# Settings and migration

From 0.9.3 through 0.9.6, temporary changes required the desktop dialog. In 0.9.7 a matched native choice can also select a temporary advisory preference. Raising or disabling an existing daily limit still requires desktop review. Old temporary confirmation lines and override flags cannot approve changes. Other settings, first-day reconciliation and synthetic tests keep their exact main-chat save flow with one optional final LF or CRLF.

Use the plugin's setup action where available or open Fuel Guard Settings (fuel-configure) in the skill picker. The guided menu runs in chat. It displays the current policy, lets you choose multiple edits and previews changes before saving. Using it involves a normal conversation. Background monitoring remains inference-free.

Weekly and five-hour warning levels are remaining percentages of their own windows. The optional daily allowance is measured in weekly percentage points spent. A 15-point budget differs from a warning at 15% remaining. The credit interval does not change either allowance.

An exhausted allowance retains its original weekly floor even if consumption continues. At a weekly reset, earlier spending remains in the daily total. Review the [private handoff guide](device-handoff.md) before comparing devices. Keep personal transfer records out of chat.

## Shared estimates

From 0.9.4 onward use Fuel Configure to choose `forecast=status` for local estimates or `forecast=alerts` to include advisory warnings. The default is `forecast=off`. Confirm the preview and verify the result with Fuel Status. An absent setting means off. Enabling this feature starts a new series from future hook reads. No extra account requests, monitoring turns or background processes are scheduled.

The estimate compares the last interval with the full retained interval. It shows a whole-minute range until exhaustion at those rates, the sample age, the earliest lower bound and any unknown constraints. The comparison uses daily points under the recipient's policy, weekly and five-hour percentages, and finite directly reported credits separately. A credit-only estimate requires an existing configured profile. The forecast never converts balances into money or assigns shared usage to a task.

At least three identified samples over two minutes and two decreases are required. The last interval must decline. Each gap and the age must be at most 90 seconds. Up to 64 readings per constraint are retained. Unknown includes stale or missing data, flat recent readings and ranges beyond reset or local midnight. A refill or account switch starts fresh evidence. Uncertain daily usage and waivers suppress the daily estimate. A device import or applicable grant change requires fresh daily evidence.

Alerts require the whole binding range to be within ten minutes. An ordinary warning at the same boundary keeps its original instructions. Two separate estimates with at least 15 minutes at the lower end rearm a warning, as does a new verified window. Each chat or worker has its own receipts. Pauses can cause early warnings, abrupt acceleration can leave little notice, and a long tool-free interval can miss exhaustion entirely. Estimates never authorize spending or stop work.

## Using a phone

In 0.9.7 ask “Use Fuel Override to check native choice delivery without changing my settings.” Choose **Verify delivery** and check that Fuel Status reports `verified` for the same reference. This test cannot change your allowance. To review an actual preference, try “Use Fuel Override to show a native choice for a shared 20-point daily total.” A preview alone leaves policy unchanged.

The default option keeps your setting. Review the scope, effect and expiry, then select the appropriate apply option once. Nothing needs copying. The five-minute review expires early if the proposal or accounting changes. Fuel Status must show `applied` for the same reference and the expected revision and policy. If your reply was lost, check status before requesting anything else. No automatic retry or second dialog.

This experimental path relies on the normal Codex client and both trusted hooks. A chat message alone, generic approval, script flag or copied reference is insufficient. The plugin cannot distinguish a human click from a client that can supply both matching events. Only use it on a trusted host. Choices adjust local advice only. They cannot purchase credits or override independent instructions.

If the host lacks the question tool or does not deliver a matching reply, request desktop review separately when ready. The original desktop dialog remains mandatory to relax a persistent limit or reconcile a provisional reset gap. Before leaving, you can approve a time-limited waiver there. If you already have trusted remote desktop access, you can operate that same dialog yourself. Otherwise wait until you are back. Nothing queues for later approval. If a request times out or the connection drops, check Fuel Status before considering another request. Monitoring continues at normal hook boundaries.

## Timed floors and weekly resets

In 0.9.8 ask “Set a shared 3% weekly floor until 6 p.m. today.” Review the old terms, new scope, local and UTC expiry and weekly reset behavior. A new confirmed decision replaces all earlier terms in its scope, including overlapping pre-upgrade grants and waivers. Explicit removal remains issuer-only. A different main chat can propose a new shared policy for review. Cancellation preserves the current policy. Removing the replacement never restores the old policy.

When the deadline is omitted, use the next local midnight, even on a short or long daylight-saving day. A fresh request never inherits an old time or reset selection. Resolve explicit dates and times in the user's local zone before converting to UTC. Clarify ambiguous clock times. For instance, on December 29, 2026 in New York, 18:00 is 23:00 UTC. Preview with `preview-popup --profile override shared floor=3 until=2026-12-29T23:00:00Z` using a future date for actual requests. Waivers use `preview-popup --profile waiver shared midnight` or an absolute UTC time instead of midnight. The same trailing arguments work for desktop review.

| Weekly reset choice | Effect at a confirmed weekly reset |
| --- | --- |
| Stop (default) | End the override and return to other applicable guidance. |
| Continue | Keep the absolute weekly floor or unrestricted daily pacing through resets until expiry. This can use the new allowance. |
| Ask | End the override and request a new choice once at the issuing chat's next eligible hook before expiry. No automatic extension. |

The native question offers those choices for floors and waivers. To review one explicit policy append `reset=stop`, `reset=continue` or `reset=ask`. The desktop dialog uses stop when omitted. Numeric daily totals are limited to this day and stop at reset. Uncertain resets suspend guidance pending verified accounting. A five-hour reset or credit change has no effect on this choice.

Fuel Status is authoritative for local plugin policy. Read `daily.policies` for type, scope, value, until (Unix milliseconds) and resetPolicy. A weekly floor measures remaining points above the period's low-water threshold. Its daily equivalent can exceed 100 after a reset because earlier spending is retained. A waiver in another scope can still suspend pacing. Shared and thread grants use the larger applicable total. The plugin evaluates deadlines at reads and existing callbacks. It never interrupts a turn. External ledger copies are audit records. Independent user restrictions, actual provider limits and task permissions still apply.

Older builds cannot enforce 0.9.8 timed policies. For rollback preserve the ledger and backup, verify usage, and review any desired policy afresh. Never restore a superseded authorization from an old snapshot.

## Daily waivers

An explicit applicable user waiver already authorizes spending within its scope. Check the current time, expiry, withdrawal and independent task limits. Do not require a second confirmation to continue. Fuel Guard cannot read chat history or private ledgers for you. Its ordinary floor notice accounts for that uncertainty.

For a new waiver tell Fuel Override the scope and end date, for example “Waive daily pacing for all chats on this profile through July 4, 2027 at 4:30 PM local time.” Review the local date, time zone, UTC instant and issuing thread. Use the matching native choice or review the original desktop dialog yourself. Use `preview-waiver --profile shared YYYY-MM-DDTHH:mm:ssZ` for a read-only proposal. For desktop review the helper proposes `request-waiver --profile shared YYYY-MM-DDTHH:mm:ssZ`. Use `thread` for this chat alone or `withdraw` in place of the time from the issuing chat. A waiver can span multiple days. It expires at that exact instant. Each new work day starts its own accounting. No waiver transfers to a different account, time zone or device. A previous version may ignore a multi-day waiver after rollback. Always verify status.

The dialog runs only on an explicit request, outside the hook and database lock. It defaults to cancellation. It needs an interactive Windows desktop with Windows PowerShell and WPF under the standard Windows directory, macOS with osascript, or graphical Linux with /usr/bin/zenity. A sandbox may block it. Never automate the decision. Missing UI, cancellation, stale evidence, a changed account or concurrent budget edit cannot authorize spending. Recheck status after timeouts or missing responses. The plugin trusts the OS desktop and its local storage. It cannot defend against arbitrary same-user code that can manipulate the UI, replace its files or write SQLite directly.

Check daily.policyRevision and daily.waivers in local status. Each until value is Unix milliseconds. While daily.status is waived, left and floor reflect the underlying budget. Spending, quota alerts and credit alerts continue. Each recipient sees the longest applicable expiry at a hook boundary. Withdrawal or expiry restores other applicable permissions and daily guidance at the next eligible boundary. No automatic turn is scheduled. The plugin does not synchronize waivers across devices.

## Guided checks and temporary changes

Run `setup --profile` from the installed skill for local status and hook inspection. Review prerequisites, coverage, local day and preferences. Cancel by submitting nothing. On first use leave prior spending unknown until verified reconciliation or a new observed day. Missing CLI rows leave live desktop trust unverified.

Use `preview-override --profile thread 18` for a daily total of 18 points or `preview-override --profile shared floor=40` for a weekly floor. Use `revoke` from the issuing chat to remove a grant. Check both the selected policy and the effective budget. Other scopes may still apply.

Use `request-override --profile SCOPE VALUE` to present a temporary grant or revocation. For a permanent increase or disabling an existing daily limit use `request-limit --profile VALUE` separately. Check daily.policyRevision, threadGrant, sharedGrant, limit and left using read-only status after a decision. No model response, command switch or pasted permission string approves a request.

For an optional check use `preview-test --profile` and have the user submit its exact test line. The next main-chat PostToolUse within five minutes of preview attempts one simulated 21% to 20% crossing. Use `preview-test --profile gap` for a simulated two-minute gap ending at 4% with one checkpoint notice. Both use the default thresholds and run at an existing boundary. Normal accounting continues independently. Read status after that boundary. Written means hook output only. Ask the tester to confirm receipt separately. A crash may leave delivery uncertain. No turn is scheduled and no response is retried.

## Saving from a restricted workspace

Run `node $entry preview --profile creditStep=5 'weeklyThresholds=30,15,5'` after selecting the installed entry below. Review the values and paste the complete Fuel Guard save line alone in the same main chat within five minutes. Only the trusted advisory UserPromptSubmit handler can apply that line. Use `node $entry status --profile --read-only` to verify the actual result before retrying. A stale policy, changed identity, missing hook, or expired preview requires checking status first. The checksum binds the request to the preview context and provides no proof of who sent the chat message. Treat any client able to submit prompts as able to request changes.

Use a separate `preview --profile reconcile baseline=N used=N reset=N low=N` only with independent evidence. Use a separate native choice or desktop review for a grant or revocation. No project mailbox, automatic elevation, global instructions or daemon are involved. If hooks cannot write, use ordinary PowerShell.

## Command line

For the experimental Unix pickers use `/bin/sh "$entry"` in place of `node $entry`, with entry pointing to the installed launch.sh. Prefer the packaged skills for setup.

Use the packaged plugin.mjs with Node.js 24. In ordinary PowerShell, set the following variables to the current installed version and profile. For a disposable profile, set CODEX_HOME before running the commands.

```powershell
$base = if ($env:CODEX_HOME) { $env:CODEX_HOME } else { "$HOME\.codex" }
# Use the source from the installed skill path. The CLI catalog uses fuel-guard-lab.
$source = "created-by-me-remote"
$entry = "$base\plugins\cache\$source\fuel-guard-preview\0.9.1\plugin.mjs"
node $entry doctor --profile --hooks --read-only
```

Use `--profile` for DATA in the examples below. It resolves the installed cache entry and verifies its version in the current Codex home. A conflicting PLUGIN_DATA or unknown cache layout stops the command. Never guess a fallback.

Run commands that change settings from the granting Codex thread with its actual CODEX_THREAD_ID. Never invent an identity. Wait for a fresh weekly reading at a prompt or tool event. Use the local date in doctor. All changes require explicit user direction. These flags record operator intent and cannot authenticate consent. Do not run all examples as a batch.

| Example arguments after plugin.mjs | Meaning |
|---|---|
| `configure DATA DATE --user-authorized thresholds=20,10,5 creditStep=25` | Shared included-window and credit settings |
| `configure DATA DATE --user-authorized weeklyThresholds=40,25,10` | Weekly warnings only. Keep five-hour levels unchanged. |
| `configure DATA DATE --user-authorized weeklyThresholds=inherit` | Follow the base warning list again |
| `configure DATA DATE --user-authorized dailyLimit=12` | Enable a shared 12-point limit |
| `request-limit --profile off` | Disable daily guidance without erasing usage |
| `reconcile DATA DATE 69 9 RESET --low=60 --from-ledger` | Import an independently verified 69% baseline, 9 spent and 60% minimum for this weekly reset |
| `request-override --profile thread 18` | This thread can spend up to a total of 18 shared points today |
| `request-override --profile shared floor=50` | Convert an explicit weekly floor into a shared daily total |
| `request-override --profile thread revoke` | Withdraw this thread's extension |

Substitute the absolute data path, effective date and weekly reset in Unix seconds. Read resetsAt from the fresh codex window with minutes equal to 10080. Do not use example values as evidence. Use one to ten distinct whole percentage thresholds from 1 through 99. Credit steps are whole numbers from 1 through 1,000,000 measured from zero. A change rebases on the last known balance. After primary loss the first fresh credit sample establishes a new reference.

New profiles report unconfigured until you explicitly choose a daily policy. Use dailyLimit=off to acknowledge no daily limit. Each chat gets one reminder while unconfigured. Settings require a successful work hook and a weekly sample with a valid reset no more than 90 seconds old. An empty profile can also indicate complete data loss. Verify prior restrictions independently. Enabling daily guidance on the first day needs ledger reconciliation or a verified next local day. If no earlier work occurred, explicitly confirm the starting balance and zero spent. Never assume zero. Existing 0.3.3 accounting retains 15 points, grants, revocations and spending. A daily limit is 1–100 points. Revoke active extensions before changing it. An override increases the day's total up to 100 and expires on local rollover. The largest applicable total wins. Overrides do not transfer to child identities. No credit balance supersedes the user's limits.

## Switching installation sources

1. From the existing installation record the current settings, date, reset, baseline, minimum and grants privately. Back up the old state as described below. In 0.7.5 and earlier the profile shortcut assumes fuel-guard-lab. Use the verified explicit data directory for that source.
2. Different marketplaces have separate data directories. Disable the old copy and its three handlers. Retain its files for rollback. Restart Codex once other tasks are safe to pause. An open process may still run cached handlers.
3. Install only the chosen archive. Review each new command in Settings → Hooks. Verify the source and version in status, the effective data path and recent events for this chat. Cache presence alone cannot prove duplicate execution. Compare counters across two ordinary tool events before accepting the switch.
4. If the data directory changed, preserve the existing policy and usage from independent evidence. Apply only explicitly approved settings, reconcile earlier spending and verify grants before relying on the budget. Never merge live databases. Update any pinned global instructions to point to the active entry. On rollback disable the new handlers first and account for intervening spending.

## Upgrade and rollback

1. Record the effective date, reset, baseline, current-period minimum, total used, settings and authorized grants. Stop all writers before copying. Make a SQLite backup using the backup API plus daily-recovery.json in a private folder. Retain the exact older package.
2. Keep the same plugin and source IDs. Refresh the dedicated source in place and re-add the package using the documented selector. Never run old and new hooks together. Recheck trust, one handler per event and real health. Verify balances against independent evidence before relying on the upgrade.
3. If rolling back, pause hooks, preserve newer state separately and restore the matching earlier package and backup together. Reconcile intervening usage and reapply only valid grants. Versions before 0.7.7 cannot read the optional weeklyThresholds field. Restore the paired prior backup. Older 0.3.3 cannot represent custom preferences or import a lower minimum after upward jitter. Keep the independent ledger authoritative and retain the stricter spending decision. On return to this alpha supply the verified current-period minimum with --low if it predates the restored snapshot. Never import a minimum from an earlier weekly period.
4. Run `node scripts/probe-upgrade.mjs` from a Git checkout with tag v0.3.3 for the disposable accounting rehearsal. It uses synthetic readings and sequential writers and never changes trust. Test actual desktop replacement separately.
