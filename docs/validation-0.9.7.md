# 0.9.7 native advisory choice evidence

## Physical display check on 2026-12-29

The owner reported a clickable question on Windows Desktop and selectable choices on a phone in the same ordinary chat. Both harmless replies arrived. Phone OS, app version and the identity of the device that sent each reply were not independently established.

The observed tool was `request_user_input_async`. Both replies reached the conversation as a single structured question reply with a question-item identifier, echoed question and answer. Read-only checks of installed 0.9.5 showed the latest prompt hook time move at both replies. A tool callback also occurred at dispatch. Timestamps do not prove what the plugin saw. No prompt text, answer, account, message identifier or screenshot is needed for this evidence.

The earlier [0.9.6 experiment](validation-0.9.6.md) concerns the different, synchronous `item/tool/requestUserInput` interface. Its Default-mode limitation does not rule out the asynchronous tool in this Desktop session. [Codex hooks](https://learn.chatgpt.com/docs/hooks) document tool arguments and identifiers and a submitted prompt. They do not promise this particular host's envelope on every build. This is a trusted-client convenience for advisory settings. An actor able to fabricate both hook invocations or control the client or local files remains outside this boundary.

**Evidence limit.** The active build during the display check was 0.9.5. No live 0.9.7 hook, grant, synthetic spending change, trust edit or installation was involved. Physical display is verified by user report. A packaged candidate still needs separate end-to-end testing on a disposable Desktop profile and paired phone.
