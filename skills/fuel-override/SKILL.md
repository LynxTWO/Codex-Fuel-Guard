---
name: fuel-override
description: Review temporary Fuel Guard pacing for a chat or the current profile. Prefer one native advisory choice. Check its delivery or use the desktop dialog on explicit request.
---

# Fuel Override

Use only the installed plugin in the current Codex profile. Never guess an identity or choose a sibling installation. Honor existing applicable user or ledger waivers within scope and time without asking again. Keep metering and independent spending instructions in force. Advisory choices never authorize purchases, external spending, command permissions or a change to another limit.

On Windows set `$node = Join-Path $env:ProgramFiles 'nodejs\node.exe'`. Set `$entry` to the absolute path of [the packaged CLI](../../plugin.mjs), relative to this installed skill directory. Resolve from the installed plugin, never the user's project. Use the current Codex profile. If Node.js 24 is unavailable, report the prerequisite.

Read `& $node $entry status --profile --read-only`. Require the main chat's real CODEX_THREAD_ID and explicit user direction. For a change require fresh verified daily accounting. Never request a decision from a worker, hook, plan mode or unattended job. Clarify uncertain scope, value, date or time zone. A preview alone must never change anything.

## Native choice on desktop or phone

Prefer this route when the host exposes the asynchronous question tool and the user wants to select an advisory preference. Do not use it for permission requests. One question covers one change. It relies on the ordinary client and trusted hooks and cannot independently prove human identity.

- For a grant, generate `& $node $entry preview-popup --profile override SCOPE VALUE`. VALUE is a daily total above the base through 100, floor=N for a one-time weekly floor conversion, or revoke by the issuer. Expires at local midnight.
- For a waiver, generate `& $node $entry preview-popup --profile waiver SCOPE VALUE`. VALUE is a future absolute UTC YYYY-MM-DDTHH:mm:ssZ or withdraw by the issuer. Resolve the local end time including multi-day dates and show both local and UTC. Clarify nonexistent or repeated local times.
- Use thread for this chat or shared for this profile including workers. Other authorizations may still apply.
- Only for an explicit harmless delivery check, generate `& $node $entry preview-popup --profile test`. This verifies the choice path without changing policy.

For preview-only requests explain the result and stop. Otherwise send the returned JSON as the complete argument to `functions.request_user_input_async` once, verbatim. Preserve the exact title, reference, option order and wording. Never send the JSON as chat text, paste a code, submit an answer, simulate a hook, use a different tool or assume the first choice was selected. Do not start another turn or poll. The question expires after five minutes.

When a reply arrives, read status again. Match `observation.nativeChoice.reference` to the question's final reference. Report success only for `applied` with matching daily.policyRevision and actual threadGrant, sharedGrant or waivers, scope, floor and usage. A delivery check requires `verified`. Respect `kept`. A missing, unmatched, stale or ambiguous result is unconfirmed. Report once, preserve prior limits, and never submit again automatically.

## Desktop fallback

If the native route is unavailable, explain the original desktop dialog once. Do not launch it automatically. If away from the computer, offer a preview, a bounded waiver arranged before leaving, or the owner's existing trusted remote desktop. Never set up remote access. If readiness is unclear ask whether the owner can operate the dialog.

To preview the desktop path only, use `& $node $entry preview-override --profile SCOPE VALUE` or `& $node $entry preview-waiver --profile SCOPE VALUE`. Only on explicit request with the owner ready, run `& $node $entry request-override --profile SCOPE VALUE` or `& $node $entry request-waiver --profile SCOPE VALUE`. Never click or automate the dialog. Never use a settings save or an authorization flag. For provisional usage, use only `& $node $entry request-reconcile --profile TOTAL` with the user's independently verified current-day total through 200 and desktop review. Otherwise wait for a verified opening. Check read-only status after any outcome. A missing acknowledgement never justifies a retry.
