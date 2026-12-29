# 0.9.7 native advisory choice evidence

## Physical display check on 2026-12-29

The owner reported a clickable question on Windows Desktop and selectable choices on a phone in the same ordinary chat. Both harmless replies arrived. Phone OS, app version and the identity of the device that sent each reply were not independently established.

The observed tool was `request_user_input_async`. Both replies reached the conversation as a single structured question reply with a question-item identifier, echoed question and answer. Read-only checks of installed 0.9.5 showed the latest prompt hook time move at both replies. A tool callback also occurred at dispatch. Timestamps do not prove what the plugin saw. No prompt text, answer, account, message identifier or screenshot is needed for this evidence.

The earlier [0.9.6 experiment](validation-0.9.6.md) concerns the different, synchronous `item/tool/requestUserInput` interface. Its Default-mode limitation does not rule out the asynchronous tool in this Desktop session. [Codex hooks](https://learn.chatgpt.com/docs/hooks) document tool arguments and identifiers and a submitted prompt. They do not promise this particular host's envelope on every build. This is a trusted-client convenience for advisory settings. An actor able to fabricate both hook invocations or control the client or local files remains outside this boundary.

**Evidence limit.** The active build during the display check was 0.9.5. No live 0.9.7 hook, grant, synthetic spending change, trust edit or installation was involved. Physical display is verified by user report. A packaged candidate still needs separate end-to-end testing on a disposable Desktop profile and paired phone.

## Reproducible isolated checks

Run `node scripts/probe-native-choice.mjs <absolute-codex-executable>` from a clean checkout. The Windows run used bundled codex-cli 0.180.0-alpha.5.1 with Node 24.17.0. The probe gives an empty profile a local provider and a fixture model catalog explicitly offering the asynchronous question. Tool availability on other models or clients must be checked separately. No live account, plugin installation, permission response or hosted inference participates.

- Native transport passed in Default mode. One disposable turn produced one asynchronous agent message with the exact title, options and originating call ID. The local fixture received a successful dispatch acknowledgement. The script supplied a harmless synthetic answer via the same turn. Its echoed text matched exactly.
- The separate simulated adapter passed. It paired the observed question and call ID with the scripted response in synthetic hook inputs. The harmless receipt was recorded once with unchanged settings and daily usage. The probe does not install or trust a hook.
- [Codex's asynchronous handler](https://github.com/openai/codex/blob/main/codex-rs/core/src/tools/handlers/request_user_input_async.rs) and [tool registry](https://github.com/openai/codex/blob/main/codex-rs/core/src/tools/registry.rs) describe the dispatch and default post-tool payload. These upstream sources can change. They do not guarantee which client replies will trigger UserPromptSubmit. Production Fuel Guard only consumes ordinary hook callbacks. It never steers a chat or starts a model turn.

The tests exercise a normal trusted client. A copied reference, a save line or a generic approval response cannot apply these preferences. Someone who controls the client or can synthesize a matching pair of hook inputs can still impersonate a selection. Keep independent spending and permission rules in force.

## Separate field check still required

Use a separately provisioned, disposable Codex Desktop profile with this exact picker, an isolated test ledger and its own paired phone. Keep the ordinary installation and its hook trust untouched. Confirm the version and profile using read-only status. Review only the candidate's three hooks in that test profile. Never use the production account ledger as the test ledger.

1. In the main chat ask “Use Fuel Override for a native popup delivery check only. Make no changes. Read Fuel Status after I answer.” Confirm `pending` for the new review in the test profile, then choose **Verify delivery**. Require `verified` for that reference, unchanged policy and a single receipt.
2. On the synthetic ledger only, propose an explicit temporary chat total above its base. Confirm the first choice is neutral. Test keeping it, cancelling, expiry and an intervening ledger change on separate fresh questions. The prior policy must survive. Give a cancelled review five minutes to expire if no cancellation callback arrives.
3. On a fresh unchanged proposal, select **Apply change** once. Check one matching revision, the proposed local thread grant, accurate floor and preserved usage. The other test chat must retain its original limit. Verify revocation by the issuer. Repeat in the same profile from the phone. An output acknowledgement alone is insufficient.
4. Record build, platform, observed field matches, whether a receipt and expected change were observed, and timing only. Do not collect raw prompts, identifiers, account information, quota values, hashes of private data or logs. Stop after an ambiguous result and check status before another proposal.

An unsupported host can still use the desktop dialog on explicit request. An unanswered question never opens it. Persistent limit relaxation and provisional reconciliation require desktop review. See [settings](settings.md#using-a-phone) and [receipt troubleshooting](diagnostics.md#native-choices-since-097).
