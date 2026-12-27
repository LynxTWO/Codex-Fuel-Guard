# 0.9.3 local authorization

## Incident review

On December 27 the installed 0.9.0 prompt hook recorded activity inside the five-minute confirmation lifetime. Both profile status and the Windows doctor showed policy revision zero and no waiver. The local session archive available for review ended before the incident. No retained evidence identified the input bytes or a specific rejection branch. The shared ledger recorded the user's authorization separately.

Before changing code, the sandbox regression suite reproduced rejection of a single LF or CRLF on temporary permissions, and rollback when output fails. Context drift (including account, session, version and revision) can also invalidate a preview. A newline remains a hypothesis. Do not replay the user's token or claim that monitoring health proves a write succeeded.

## Tests and boundaries

- `test/multiday.test.mjs` covers DST, two local midnights, skipped days, a narrower overlapping waiver, issuer-only withdrawal, identity gaps and exact expiry. `test/sandbox.test.mjs` adds SQLite recovery, duplicate submissions after missing output, process errors, stale decisions and fabricated hook messages.
- The approval tests substitute the child process result. The Windows preflight loaded PresentationFramework and resolved System.Windows.MessageBox without showing a prompt. Neither result proves human interaction.
- The existing FG1 implementation satisfies the 0.9.3 reconciliation design without a new transfer format. The storage and handoff suites check private input, compatibility, duplicate and lost responses, crash recovery, transactional revalidation and synthetic three-device convergence. The transfer tests now also exclude multi-day authority. No transfer to another device was performed.
- Use `npm run qualify -- --variant=universal --require=alpha` from the clean candidate commit. The full Windows runner includes upgrade and rollback with the 0.9.2 universal ZIP. Keep native Desktop testing separate.

## Native checklist (open)

In an isolated installed profile with fresh verified daily accounting, request a shared waiver ending after the next local midnight. Verify the local date, zone, UTC expiry, scope and requesting thread. Decline, close and time out separate requests and check for an unchanged policy revision each time. Approve one request yourself. Read back the revision and expiry, restart, check a second chat, then withdraw from the original thread. Repeat with a thread-only waiver and confirm that another thread receives no permission. Keep normal usage and quota warnings enabled. Record OS, plugin digest, outcome and failure category only. Do not share account data, prompts or raw logs.
