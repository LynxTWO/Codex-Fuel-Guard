# 0.9.8 qualification — timed floors and weekly resets

Windows x64, 2026-12-29. Candidate `78d49508e351e4b3e5eefa4bce47db6bdb721ee1`. Node 24.17.0 and Codex CLI 0.180.0-alpha.5.1. Tests used disposable data. The user's 0.9.7 plugin, settings, ledger policies and trust remained in place.

## Regression

The earlier live 0.9.7 approval for a shared 3% floor through midnight coexisted with a waiver through 18:00. The regression fixture starts with both. It verifies that a single new confirmation retires both old terms, sets the next local midnight, retains measured usage, and prevents old terms from coming back on withdrawal. An independently imposed spending limit still applies. A user must review a new decision to replace old terms after upgrading.

Tests cover exact expiry, both daylight-saving transitions, replacement after restart, concurrent and stale replies, wrong thread, multiple weekly resets, missing evidence, and reset coinciding with expiry. A worker cannot consume the issuer's reset question. Stop ends the temporary policy and resumes other guidance. Ask also queues a single request at an eligible issuer boundary while the original deadline is still ahead. Continue retains the absolute floor or waiver. No mode interrupts a turn or schedules a new one.

## Local evidence

All three clean runs passed. Counts below are per run. The same test suite ran for each archive.

| Archive | Gate | Burst p95 | Burst maximum |
| --- | --- | ---: | ---: |
| Universal picker | Alpha | 1742 ms | 1804 ms |
| Windows catalog | Beta | 1949 ms | 1980 ms |
| Windows picker | Beta | 1814 ms | 1833 ms |

- 317 functional passes and 89 incident checks. Windows skipped two Unix-specific executable and launcher tests.
- 24 stress passes, 48 recipients each received one delivery, zero burst errors, quota timeouts or lock timeouts.
- 47 of 47 injected defects detected, including faulty reset continuation, stale waivers, expiry, missing renewal requests and forecast scope leakage.
- 28 first-use passes including upgrade and rollback from 0.9.7. A disposable profile exercises the prior package and intervening usage. For live rollback follow [the paired backup procedure](settings.md#upgrade-and-rollback).
- 389 isolated quota runs and 168 synthetic forecast histories. Handoff covered 160 ledgers, 960 merge orders and 5,760 previews.

The independent native-choice matrix passed 700 cases across 10 zones including 500 no-change paths, plus 16 SQLite checks. The installed CLI with a scripted loopback provider accepted an asynchronous question and synthetic response. Hook delivery was simulated. In a separate empty profile the CLI listed four skills and three untrusted hooks. Read-only status and PowerShell echo launches passed. The CLI warned that its temporary home could not host PATH aliases. Both probes used the absolute executable.

All six ZIPs passed CRC, path, filename uniqueness, manifest, source and checksum checks. File inventories and hook declarations matched 0.9.7 after version normalization. The Windows catalog embeds the same plugin contents as the Windows picker. Universal picker SHA-256 is `c16e7195092e38a77b8217fa4a256c4119d07d8f0c10c6ca7e87714cf45d2039`.

## Reproduction

Use the rollback archives and setup in [qualification](qualification.md). Save each report before the next run overwrites it.

```powershell
node scripts/test-native-choice-scenarios.mjs
node scripts/probe-native-choice.mjs (Get-Command codex.exe).Source
node scripts/probe-universal.mjs (Get-Command codex.exe).Source
node scripts/qualify.mjs --variant=universal --require=alpha
node scripts/qualify.mjs --variant=catalog --target=windows-x64 --require=beta
node scripts/qualify.mjs --variant=picker --target=windows-x64 --require=beta
```

## Open field check (5C.5)

Use a separate test profile with the paired phone and no production writers. Check the version and recipient, then follow the [native delivery check](validation-0.9.7.md). Verify all four choices are visible and readable on each device. Keep the initial setting once, verify the matching receipt and unchanged revision, then approve a short timed floor in that isolated profile. Confirm the matching applied receipt, exact scope, expiry and reset choice in Fuel Status. Replace with a floor omitting the time and verify local midnight and no old waiver. Check a sibling and restart. Restore only the test profile. Report pass/fail and versions without identifiers, raw prompts or balances.

No real paired 0.9.8 approval, real provider reset, macOS or Linux execution is claimed. Synthetic reset histories supply deterministic edge-case evidence. The popup is an advisory confirmation with no device attestation.
