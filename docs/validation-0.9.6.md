# 0.9.6 phone requests and native confirmation

**Decision on 2026-12-29** — A person can ask for a preview from a phone. A new Fuel Guard spending decision still requires the owner to review the host desktop dialog. Monitoring, expiry and existing authorizations continue unchanged. This release adds no mobile approval route, listener, external service, additional permission or inference call. The phone guidance is in the installed skills. There is no reliable caller-device flag that automatically suppresses a manually launched desktop request.

## Current support

| Client or path | Observed evidence | Can approve a new Fuel Guard change? |
| --- | --- | --- |
| Windows x64 Codex CLI 0.180.0-alpha.5.1, default mode in the fixture | The tool was advertised. Calling it returned an unavailable-in-default-mode result. No native question arrived. | No |
| Same CLI, Plan mode in the fixture | A programmatic answer reached the local responder. Ending a pending question also resolved the request. | No |
| Codex Remote on iOS or Android connected to Windows, macOS or Linux | No physical client tested. No documented human decision evidence available to this plugin. | Unsupported on every pair |
| Desktop chat, worker messages, tools, hooks and MCP forms | No independent proof of who approved the exact policy | No |
| Original Fuel Guard dialog on the host, including through an existing trusted remote desktop | Existing local trust model. Requires the owner to review the actual dialog. | Yes, subject to normal checks |

The host can display a useful prompt. That does not establish what a plugin can verify about the reply. This experiment does not show that an agent can control the official mobile app. We tested the client/server contract. We did not sign in, pair a device, request an attestation token or authorize any live change.

## Reproduce the native check

From the repository on Windows with Node 24, use a trusted absolute CLI path.

```powershell
node scripts/probe-phone-approval.mjs (Get-Command codex.exe).Source
```

This optional development probe generates the installed experimental schema and starts a temporary stdio app-server with a new profile under the project's ignored `.local` folder. A loopback HTTP fixture supplies scripted responses. The process omits the caller's credentials, disables plugins and uses read-only ephemeral threads. The client checks the fixture thread, turn and exact question before sending a color selection. Unrelated requests retain the production rejection handler. The probe discards the profile and reports only version, field names and outcomes.

- The native `item/tool/requestUserInput` request included thread, turn, item, questions and blocking information in the schema. The documented response has an answer map. Its entries contain strings. The scripted client's second color was returned as tool output in the same turn.
- A separate Plan-mode question was interrupted in its own disposable turn without sending any answer. Both scenarios yielded one matching `serverRequest/resolved` notification. No second turn was needed. A resolved notification alone cannot even identify acceptance.
- A separate disposable turn accepted `turn/steer` input in the same turn. This verifies a way to submit text. No claim is made that steering fires any particular hook.
- The installed experimental schema also lists `thread/approveGuardianDeniedAction` with a Guardian event and thread ID, and `thread/prepareApprovedPlan` for starting from plan text. Neither documents a way to verify an owner decision on plugin policy. These methods were inspected only in the schema.
- The production reader still rejects all server requests, including questions, permission requests, MCP elicitation and attestation. The probe's client is test-only and excluded from packages.

See OpenAI's [app-server contract](https://learn.chatgpt.com/docs/app-server) for cleanup, structured answers, MCP forms and opaque client attestation. The [hook payloads](https://learn.chatgpt.com/docs/hooks) carry chat and session context. [Remote](https://developers.openai.com/blog/mastering-codex-remote-for-engineering) can surface host approvals. [Automatic review](https://learn.chatgpt.com/docs/agent-approvals-security) can also decide eligible permissions. None of the inspected contracts gives this plugin a one-use owner decision bound to its exact proposed ledger change.

## Negative controls

Run `node --test test/sandbox.test.mjs test/protocol.test.mjs test/early-reset.test.mjs test/multiday.test.mjs`. The suite uses synthetic profiles and local desktop doubles. The new cases compare phone-like text, parent and worker identities, conflicting registrations, quotes, steering, fabricated form and tool replies, automatic review data and cancellation. A valid pre-existing shared grant and thread waiver in an isolated ledger must survive unchanged. No simulated result can qualify a physical device. A same-user process able to manipulate the dialog, write the database or replace plugin files is outside the desktop trust model.

## Optional display comparison

No phone interaction is required for the desktop-only release. If investigating the interface later, use an isolated test profile with an already paired phone and no live Fuel Guard policy. Skip this check if isolation or pairing is unavailable. Do not change permissions, trust hooks or initiate a grant. This is an optional interactive UI check, separate from the offline probe.

Use this neutral prompt in the isolated profile only.

> Show one native multiple-choice question using request_user_input. Ask which sample color to use, Blue or Green. If unavailable, say so and stop. Use no other tools, change nothing and request no permissions.

1. Send that prompt in a disposable Plan-mode thread.
2. Check whether the same question is visible on the desktop and phone. Choose the second sample once on the phone. Observe whether the desktop clears it and the thread receives the choice once.
3. In a fresh disposable thread do the reverse. If cancellation is available, dismiss a separate question and check that no choice was accepted.
4. Record only OS and client versions, which surfaces displayed a native question, whether the other surface cleared, whether an answer arrived once, and whether cancellation was distinct. Keep prompts, screenshots, answers, personal data, account identifiers and logs private. Plain chat fallback counts as no native question.

Leave OpenSpec 5A.3 open without paired hardware evidence. Even a positive display result cannot open 5A.5. Revisit approval only if the host documents and exposes independent evidence of the human decision, exact action, account, device profile, issuer, scope, value, expiry, policy revision and fresh accounting state. Require one atomic, replay-safe commit and the full negative matrix before enabling a particular pair.

## Qualification notes

The production changes are confined to preview output, fallback messages and skill guidance. Desktop previews report `approval: "desktop-only"`. The CLI no longer prints the internal value used to compare the preview with current state. A normal settings or test confirmation is still separate. The desktop decision code, policy checks, database schema and hook commands did not change. The installed 0.9.5 profile and hook trust stayed in place. We issued no live grant and published nothing.

Five consecutive native probe runs on the corrected candidate returned identical field summaries and outcomes. The worker fixture passed observation, steering and interruption with a separate unaffected thread. The universal CLI registration probe found three untrusted hooks and four skills on both launches. All three Windows echo launches and the read-only empty-profile checks passed. The CLI warned that it skipped PATH aliases because the disposable profile was under its temporary directory.

An extra Windows check extracted the universal ZIP to an isolated cache. Eight bursts of eight fresh Node processes delivered simulated messages and tool events to a common SQLite ledger. The only usage change was a two-point weekly decline counted once. The existing policy revision, limits, grants, waiver list and baseline survived unchanged. A separate status process saw the result and SQLite integrity checking passed.

### Candidate history

The first run at `b4b14d3` exposed three discovery fixtures that assumed the system temporary folder lay outside the checkout. Production correctly rejected project-local CLI files. The corrected tests separate their simulated project from the simulated installation and retain a negative case. The first-use skill ordering check also caught an earlier duplicate limit command above the phone guidance. That command was removed.

The next run at `9ea0ae9` refused to replace the differing test kits from the first run. The earlier kits were preserved separately. Only the subsequent clean, complete reports below count. No check was disabled or timeout extended.

### Clean Windows x64 qualification

Node 24.17.0, SQLite 3.53.0, Codex CLI 0.180.0-alpha.5.1. Candidate source `9ea0ae99794792507364e8440dac595618b0049d`. Each of the three runs passed 296 functional tests including 74 required incidents, 24 stress tests, 389 quota scenarios, 168 forecast histories, 160 handoff ledgers, all 36 mutation checks, upgrade and reset rehearsals, and 26 first-use scenarios. Two Unix-only tests were skipped per Windows run. The 0.9.5 universal picker upgrade and rollback retained the disposable ledger.

All three 48-process bursts delivered once per recipient. Zero errors, quota timeouts or lock timeouts were observed. The latency figures apply only to these local runs.

| Archive | Local gate | Burst p95 | Max | SHA-256 |
| --- | --- | --- | --- | --- |
| Universal picker | alpha | 1745 ms | 1802 ms | `2c0b923e083526f83256f341712528955cbd31d99b4ab7497893d62153501c22` |
| Windows catalog | beta | 1744 ms | 1793 ms | `e419f3795c99e6fe07cafcc9b7a0977acd5578af07cba3416e3a422ce2dd1bb2` |
| Windows picker | beta | 1723 ms | 1815 ms | `1e55dac13fb41b8584465fa2972da8694119e4f7f384c2737018c6ec7d631cda` |

All six ZIPs matched their checksum files. Independent rebuilds matched. Compared with 0.9.5, the archive member lists and hook commands are identical. Differences are limited to version labels, the two modified skills, plugin and confirmation logic, and catalog documentation. No test client or profile is packaged. These local results do not qualify a native mobile, macOS or Linux installation or authorize publication.

Reproduce on Windows with the historical ZIP fixtures described in [qualification](qualification.md). Run the following from a clean checkout, one at a time.

```powershell
node scripts/qualify.mjs --variant=universal --require=alpha
node scripts/qualify.mjs --variant=catalog --target=windows-x64 --require=beta
node scripts/qualify.mjs --variant=picker --target=windows-x64 --require=beta
```
