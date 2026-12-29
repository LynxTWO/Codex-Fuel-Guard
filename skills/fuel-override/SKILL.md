---
name: fuel-override
description: Preview a temporary thread or shared daily change. Opening Fuel Guard’s desktop dialog requires explicit user direction.
---

# Fuel Override

Check the active installation with status --profile --read-only before granting or revoking. Do not substitute a sibling directory if identity is uncertain.

On Windows set `$node = Join-Path $env:ProgramFiles 'nodejs\node.exe'`. Set `$entry` to the absolute path of [the packaged CLI](../../plugin.mjs), relative to this installed skill directory. Resolve from the installed plugin, never the user's project. Use the current Codex profile. If Node.js 24 is unavailable, report the prerequisite.

Read `& $node $entry status --profile --read-only`. Require fresh verified daily accounting, the main chat’s real CODEX_THREAD_ID and explicit user direction. Ask about unclear scope or amount. Preserve independent spending instructions.

Honor existing applicable user or ledger waivers without asking again. Check scope, current time, expiry and withdrawal. A local zero balance alone cannot invalidate external authorization.

## Check desktop access first

Before any new change explain once that the owner must review the Fuel Guard desktop dialog on the host. A phone reply, Codex question, command approval, form, tool output or copied code cannot approve. Do not infer the user’s device from the project, thread or OS.

If the user is on a phone or away from the desktop, offer only a read-only preview unless the owner is already operating the original desktop through trusted remote access. Do not open a dialog, queue a request or retry. Say that nothing changed. Suggest a bounded waiver approved before leaving or the owner using an already trusted remote desktop to review the original dialog. Never set up remote access. If access is unclear, ask whether the owner can see and operate the dialog before launching it. Readiness alone grants nothing.

Only with explicit direction and the owner ready at that desktop may the main chat request a decision. Never click, simulate, automate or bypass it. Never request a decision from a worker, plan mode, hook or unattended job. Never substitute a settings save or an authorization flag.

For a waiver, resolve the exact end date and time using the user's time zone. Clarify ambiguous dates, repeated or nonexistent local times, and unclear scope. Show the local and UTC expiry. Use shared for this profile including workers or thread for this chat alone. Preview with `& $node $entry preview-waiver --profile SCOPE VALUE`. Only for desktop review run `& $node $entry request-waiver --profile SCOPE VALUE` with an absolute UTC YYYY-MM-DDTHH:mm:ssZ value (multiple days allowed) or withdraw in the issuing chat.

For a temporary daily total, use `& $node $entry preview-override --profile SCOPE VALUE` to check the effect. Only for desktop review run `& $node $entry request-override --profile SCOPE VALUE` to show the user the dialog. VALUE is a total above the base through 100, floor=N for a weekly floor, or revoke by the issuer. These grants still end at local midnight.

For daily.status provisional after a reset gap, do not infer spending room. Only if the user provides today's independently verified total, run `& $node $entry request-reconcile --profile TOTAL` with points used (observed usage through 200). Let the user review the latest weekly reading, reset and total. Otherwise wait for a verified opening on a new day. Weekly warnings continue.

After any outcome use read-only status to verify daily.policyRevision, daily.waivers, threadGrant, sharedGrant, floor and usage. If the dialog is unavailable or the decision is uncertain, report once. Never retry automatically. Keep counting usage and honor separate instructions.
