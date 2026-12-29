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

## Windows x64 qualification

The clean packaging and qualification candidate was `8e9da0db5f9617f7efa32c3ec34d74afdc757c6f`. Each of the three local runs passed 307 functional checks, including 83 required regressions, 24 stress tests, 389 quota simulations, 168 forecast histories, 160 handoff ledgers and 27 first-use tests. Two platform-specific Unix checks were skipped on Windows. Each run caught all 43 deliberate faults. The six-process native race covered duplicate submissions and conflicting shared changes in separate chats.

All three 48-process bursts delivered once per recipient with no errors, quota timeouts or lock timeouts. The popup column is the slowest single launch among the timed synthetic dispatch and reply callbacks for that run. The three-second hook timeout was unchanged. These local measurements do not include the user's response time or guarantee field performance.

| Artifact | Local gate | Burst p95 | Burst max | Popup max | SHA-256 |
| --- | --- | --- | --- | --- | --- |
| Universal picker | alpha | 2055 ms | 2092 ms | 492 ms | `757a1ab561a547eb6485eb5e7258a64d1d94b37cb067675364c4314826b55e4d` |
| Windows catalog | beta | 1982 ms | 2141 ms | 449 ms | `5f4237039ead274cfd5cefe13b5e4555207e491c56c57c772dd3d3444b5543d9` |
| Windows picker | beta | 2225 ms | 2288 ms | 726 ms | `66a05df5cb9b180d761cdbc977852075282e9e6b217e4aea7484a563e920615e` |

The Windows run exercised read-only previews with restricted directory permissions, synthetic application and revocation in the packaged CLI, and one harmless verification through each picker launcher. It upgraded and rolled back disposable profiles from 0.9.0 through 0.9.6, preserving usage and settings. Two CLI listings in an empty profile showed three untrusted hooks and four enabled skills. Windows PowerShell echo checks passed without creating a ledger. The CLI warned about PATH aliases in the temporary profile. All six archives matched their adjacent checksums and independent rebuilds. Compared with 0.9.6, the only extra plugin file is `native-choice.mjs`. Hook commands, events and timeouts were identical. The versioned status label changed. Review any trust prompt on an eventual upgrade. No probe, test, private profile or credential is in the packages.

Additional local exercises used synthetic data. The universal package's actual PowerShell launcher processed simulated hook input with the native fixture's exact message, options, call ID and answer. A second thread left the proposal pending. The synthetic requesting thread received one temporary grant with the requested floor and preserved usage. The exercise had no access to the live ledger. Replay produced no change. The follow-up adds a separate offline matrix and documentation only. Running `node scripts/test-native-choice-scenarios.mjs` covered 700 combinations across ten time zones plus 16 grant and waiver refresh boundaries. With fresh matching telemetry, an unchanged review remained usable at 299,999 ms and expired at 300,000 ms. These exercises do not replace the separate field check above.

Reproduce the local gates from the clean packaging candidate using the historical archives in [qualification](qualification.md). Run serially and preserve each report before running the next command.

```powershell
node scripts/qualify.mjs --variant=universal --require=alpha
node scripts/qualify.mjs --variant=catalog --target=windows-x64 --require=beta
node scripts/qualify.mjs --variant=picker --target=windows-x64 --require=beta
```

Native macOS and Linux execution, mobile device identity and the full paired Desktop workflow remain unverified for this build. The current installation remains 0.9.5. No deployment, trust edit, push or publication was part of these tests.
