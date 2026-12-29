---
name: fuel-override
description: Review temporary Fuel Guard pacing for a chat or the current profile. Prefer one native advisory choice. Check its delivery or use the desktop dialog on explicit request.
---

# Fuel Override

Use only the installed plugin in the current Codex profile. Never guess an identity or choose a sibling installation. Fuel Status governs local plugin preferences. Old ledger copies are audit history. Never inherit a replaced policy or rewrite a ledger to simulate approval. Independently applicable user instructions still govern spending. Keep metering and independent spending instructions in force. Advisory choices never authorize purchases, external spending, command permissions or a change to another limit.

On Windows set `$node = Join-Path $env:ProgramFiles 'nodejs\node.exe'`. Set `$entry` to the absolute path of [the packaged CLI](../../plugin.mjs), relative to this installed skill directory. Resolve from the installed plugin, never the user's project. Use the current Codex profile. If Node.js 24 is unavailable, report the prerequisite.

Read `& $node $entry status --profile --read-only`. Require the main chat's real CODEX_THREAD_ID and explicit user direction. For a change require fresh verified daily accounting. Never request a decision from a worker, hook, plan mode or unattended job. Clarify uncertain scope, value, date or time zone. A preview alone must never change anything.

## Native choice on desktop or phone

Prefer this route when the host exposes the asynchronous question tool and the user wants to select an advisory preference. Do not use it for permission requests. One question covers one change. It relies on the ordinary client and trusted hooks and cannot independently prove human identity.

- For a grant, generate `& $node $entry preview-popup --profile override SCOPE VALUE`. VALUE is a daily total above the base through 100, floor=N for a weekly floor, or revoke by the issuer. For a timed floor append until=YYYY-MM-DDTHH:mm:ssZ. A daily total ends at local midnight.
- For a waiver, generate `& $node $entry preview-popup --profile waiver SCOPE VALUE`. VALUE is a future UTC YYYY-MM-DDTHH:mm:ssZ, midnight, or withdraw by the issuer.
- Each change replaces earlier terms in that scope. Never reuse the old deadline or reset choice. Omitted time means the next local midnight. Resolve explicit dates in the user's local zone, including multi-day deadlines. Clarify ambiguous or nonexistent times before converting to UTC.
- For floors and waivers leave the weekly reset decision to the popup unless the user explicitly selected one. In that case append reset=stop, reset=continue or reset=ask. Stop is the default. Continue can spend into a new weekly allowance. Ask ends the override and requests a fresh decision at the next eligible hook. Never renew automatically. Use the same arguments for the desktop path, which defaults to stop.
- Use thread for this chat or shared for this profile including workers. Other authorizations may still apply.
- Only for an explicit harmless delivery check, generate `& $node $entry preview-popup --profile test`. This verifies the choice path without changing policy.

For preview-only requests explain the result and stop. Otherwise send the returned JSON as the complete argument to `functions.request_user_input_async` once, verbatim. Preserve the exact title, reference, option order and wording. Never send the JSON as chat text, paste a code, submit an answer, simulate a hook, use a different tool or assume the first choice was selected. Do not start another turn or poll. The question expires after five minutes.

When a reply arrives, read status again. Match `observation.nativeChoice.reference` to the question's final reference. Report success only for `applied` with matching daily.policyRevision and actual threadGrant, sharedGrant or waivers, scope, floor and usage. Verify daily.policies for the new type, value, until in Unix milliseconds and resetPolicy. A revoked policy must be absent. Never claim an advisory policy overrides independent instructions. A delivery check requires `verified`. Respect `kept`. A missing, unmatched, stale or ambiguous result is unconfirmed. Report once, preserve prior limits, and never submit again automatically.

## Desktop fallback

If the native route is unavailable, explain the original desktop dialog once. Do not launch it automatically. If away from the computer, offer a preview, a bounded waiver arranged before leaving, or the owner's existing trusted remote desktop. Never set up remote access. If readiness is unclear ask whether the owner can operate the dialog.

To preview the desktop path only, use `& $node $entry preview-override --profile SCOPE VALUE` or `& $node $entry preview-waiver --profile SCOPE VALUE`. Only on explicit request with the owner ready, run `& $node $entry request-override --profile SCOPE VALUE` or `& $node $entry request-waiver --profile SCOPE VALUE`. Never click or automate the dialog. Never use a settings save or an authorization flag. For provisional usage, use only `& $node $entry request-reconcile --profile TOTAL` with the user's independently verified current-day total through 200 and desktop review. Otherwise wait for a verified opening. Check read-only status after any outcome. A missing acknowledgement never justifies a retry.
