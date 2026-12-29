# First use and reversible upgrades

This guide applies to a **single-plugin picker**. A local catalog package has a different installation procedure and needs its own qualification. These steps require no global instructions, daemon, external API key or persistent permission escalation.

## Prepare an isolated test

1. Use the exact picker named in the private review sheet and compare SHA-256 with the independently supplied digest. Check the OS, CPU and plugin version. A universal file still requires a separate test on each platform.
2. Confirm Node 24 with built-in SQLite. On Windows the launcher expects standard Node under Program Files. A successful terminal command alone does not prove that the GUI can resolve Node or the bundled Codex CLI. See [compatibility](compatibility.md).
3. Check the existing plugin list. If Fuel Guard already exists, verify the registered source and active version before changing anything. Do not add a second registration to work around an unavailable hook. Use a disposable profile for qualification. Avoid using an active profile from another project.
4. In a Desktop build with the archive picker, select the ZIP, review the resulting listing and choose **Install plugin**. Confirm it is enabled. Review the three commands for SessionStart, UserPromptSubmit and PostToolUse before trusting them. A listing alone gives no assurance of activation.
5. Open a new chat. Verify the installed version, active source, four skills and recent hook activity with Fuel Doctor and Fuel Status. A missing entry in a separate CLI listing leaves live trust unknown. Check saved trust and actual execution separately. Do not grant broad permissions for a better-looking status report.

## Settings and second project

Use Fuel Configure to preview daily pacing off and a five-credit step. First discard the preview. Confirm the previous values remain unchanged. To save, generate a fresh preview and submit its exact confirmation alone from the originating main chat within five minutes. Never share a confirmation. The separate desktop approval for temporary spending changes is outside this test.

Read the settings back in both projects. Record the number of save confirmations and OS permission dialogs separately. Record unknown if a prompt was not directly observed. A blocked write can still allow a verified read-only preview. If storage is unavailable, inspect the profile in its normal desktop environment and report the failure once. Never reset the ledger to get past a permission error.

Follow the [synthetic delivery and restart test](beta-checklist.md). Compare automatic activity and intended recipient separately. The test does not need real quota exhaustion. A recorded output does not prove a model read the warning.

## Upgrade, interruption and removal

- Quiesce writers. Keep the previous archive and matching checksum. Make a verified, private backup of the profile data, including the matching database and recovery record. Preserve existing trust decisions, configuration and unrelated plugins.
- Change only the selected installation. Before relying on it, verify the active version, one source, hook state, settings, grants, baseline, spending and recovery. An incomplete import must not initialize a fresh account or overwrite the prior pair.
- If activation fails, verify the previous entry still works. If usage occurred after switching, first verify that the prior compatible version can read the latest intact ledger. Reconcile any intervening spending before restoring an earlier pair. Never restore only half a pair or assume missing usage is zero.
- Test removal only in the disposable profile. Verify that both projects lose the test callbacks and unrelated instructions and data survive. Retain the reviewed archive and backup until recovery is verified.

Complete the [private evidence form](beta-evidence.md). Do not send raw logs, prompts, native IDs, credentials, account values or private backups. Windows fixture results and human Desktop observations are distinct.
