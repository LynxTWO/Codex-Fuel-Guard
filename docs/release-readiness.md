# 1.0.0 readiness review using the 0.9.5 development build

2026-12-28, Windows x64, Node 24.17.0. The local qualification revision was `fe151bab01d40735df56c0b8747550fb7e5f7f96`. The plugin files match the [0.9.5 implementation](validation-0.9.5.md). No 1.0.0 package has been frozen or signed off. No files were published or installed. Stable asset selection returned an empty list.

## Setup checks carried forward

The [first-use guide](first-use-review.md) separates import, enablement, trust and execution. The Windows fixture covered missing Node, missing SQLite, a removed versioned CLI, missing CLI, an unlisted hook source, duplicate cached sources and denied writes. It ran with disposable homes and project folders, without a global setup instruction or inherited plugin data for normal commands.

The Windows-specific picker and universal picker each applied one initial save. Discarding a second preview caused zero writes to settings. A different session in a second project could not approve the originating session’s preview. Approval follows the original session ID across folders. The originating session confirmed once and both projects read back the new value. Each picker saw three synthetic save submissions total, including the rejected attempt. No human or OS permission prompt count is established. An initial case-sensitive assertion about the rejection message failed. Matching the actual capitalized response corrected that test. Both picker reruns passed.

The upgrade fixtures covered 0.9.0, 0.9.1, 0.9.2, 0.9.3 and 0.9.4. An unavailable staged entry point left the earlier installation usable and preserved the exact database and recovery file. Full activation and later rollback preserved settings, applicable grants, three additional usage points and an unrelated fixture. The uninstall test removed the test callbacks from two projects while retaining prior instructions and recovery. No signed Codex executable was modified.

## Release rehearsal

- The Windows catalog and the universal picker had separate clean runs. Each passed 279 functional tests with two Unix-only skips, 57 incident checks, 22 stress tests, 22 mutations, 389 quota simulations, 168 forecast histories, handoff stress and 25 first-use cases. The 48-recipient bursts had no lock or quota timeouts. Catalog p95 was 1,794 ms. Universal p95 was 1,777 ms.
- The catalog passed its Windows fixture beta gate. SHA-256 `8c1738c5453d950d5e3754fd660bdc09a2b8d8ced096ba258f331c3317d0049b`. The universal run passed the shared alpha gate. SHA-256 `18a62898850d29bc5516fde7b23c8c1b672018240f49f570faa79a2c86cd625b`. No catalog evidence was promoted into a universal target row.
- Each packaging target was rebuilt in a second process and compared byte for byte on this host. The manifests, hook events, commands, timeouts, MIT license, catalog notices, sidecars and all private picker copies were separately checked. Target-specific guides accompany the private checklist and evidence forms. Keep any returned forms private. All future stable artifacts need their own review.
- Synthetic release fixtures removed one platform while retaining three on a shared file, then withdrew all on unknown scope. A changed hash or source commit lost approval. A fallback had to match its own version, target, variant, bytes and checksum. The catalog could not borrow picker eligibility. A shared test failure or critical issue produced zero stable assets. No actual release or listing was withdrawn.

## Target decisions

| Target | Actual evidence for this candidate | Blocking evidence |
|---|---|---|
| Windows x64 | Local CLI probes, native PowerShell launch, isolated profile and fixture rollback | Independent Desktop import and trust, human approval, decline and timeout, both delivery modes and field history |
| macOS arm64 | Package rebuild and synthetic configuration cases | Native permissions and quarantine, Apple Silicon GUI launcher and CLI discovery, Desktop and field review |
| Linux x64 | Package rebuild and synthetic configuration cases | Native GUI, mount and shell permissions, Desktop and field review |
| Linux arm64 | Separate archive rebuild and synthetic configuration cases | Independent ARM64 hardware, native GUI, launcher and mount permissions, Desktop and field review |

No target has a reviewed stable fallback, current candidate CI sign-off or approval. Historical results for other hashes do not qualify this revision. A real candidate needs three green CI jobs on its frozen commit, independent review of the [full checklist](beta-checklist.md), exact artifact binding, ordinary and persistent receipt, setup, permission and rollback checks, and at least 100 normal refreshes across two or more local days with at least 99% success, no current outage and no missed writes. Do not manufacture this traffic. See [qualification and withdrawal](qualification.md#selective-release-rehearsal-for-100).

The intermittent duplicate cold read from the first 0.9.5 run remains a field observation to watch. A synthetic backstep reproduces that symptom, but no original timestamp trace established its cause. The worker observer is limited to the supervisor and the forecast remains optional. These limits must be carried into any subsequent release decision.
