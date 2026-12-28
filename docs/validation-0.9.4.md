# 0.9.4 predictive warning qualification

## Decision

Keep forecasts **off by default**. Choose `forecast=status` to inspect estimates silently or `forecast=alerts` for a compact advisory at an existing boundary. Neither changes permissions. Exact quota, daily and credit warnings remain independent. A range describes two observed rates, with no statistical confidence guarantee. Variable work, other clients, time between hooks and changes in consumption can make the estimate early or late. Do not use it to promise enough time for a particular job.

## Synthetic holdout

Run `node scripts/backtest-forecast.mjs`. The seven profiles use 24 histories each, with a fixed seed. The estimator receives only each observed prefix. The scorer sees 120 minutes and stops making decisions after minute 110 so each decision has ten minutes of follow-up. These are simulation results, with no customer traces or hosted inference.

| Profile | Depletions | Scored estimates | Within range | Midpoint MAE (min) | Alerts | Early | Misses | Mean timely lead (min) |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| Steady | 24 | 592 | 592 | 0.42 | 24 | 0 | 0 | 10 |
| Lumpy | 24 | 523 | 321 | 5.02 | 24 | 12 | 12 | 8 |
| Pause | 7 | 46 | 46 | 0.42 | 21 | 14 | 0 | 6.57 |
| Acceleration | 24 | 410 | 266 | 23.32 | 24 | 0 | 0 | 5.17 |
| Slowdown | 24 | 779 | 639 | 9.62 | 24 | 12 | 12 | 8.5 |
| Late burst | 24 | 69 | 69 | 3.01 | 24 | 0 | 0 | 1.96 |
| Credits | 24 | 577 | 577 | 0.39 | 24 | 0 | 0 | 10 |

Mean absolute error scores only estimates for histories with an observed depletion. An early alert has no depletion within ten minutes. A miss means no alert in the final ten minutes before depletion. A premature alert can latch and also result in a miss. Lead measures the first timely alert only. Across these scenarios 38 of 165 alerts were premature and 24 of 151 depletions lacked timely notice. These proportions depend on this mix of stress cases. The largest midpoint errors arose with acceleration. A late burst left less than two minutes on average even when a warning was timely.

## Regression checks

- A drop from 1.2 to 1.1 to 1.0 credits at minute intervals originally produced a 9–11 minute range, suppressing the ten-minute alert. The estimator now uses exact integer arithmetic for the decimal balances, elapsed time and outward rounding. Tests cover both sides of that boundary.
- Repeat reads from cache cannot add samples or corroborate recovery. A failed output remains retryable. Two distinct estimates with at least 15 minutes at the lower bound can rearm a recipient. Simultaneous exact checkpoint and predictive notices share one message.
- Scoped overrides and withdrawals affect only the applicable daily estimate. An import, reset, refill, identity change or gap invalidates affected evidence. A daily waiver, provisional accounting or unsupported zone leaves the daily estimate unknown. The independent windows and directly observed finite credit balance remain eligible when fresh.
- Tests use synthetic quota, mock desktop decisions and isolated SQLite profiles. Status and alert modes share the existing read budget. No inference, user policy change or live plugin replacement is required.

## Windows x64 qualification

Clean implementation `bd553f7253cccbfe52344fb0ee8ed89705a68b46`, Node 24.17.0. Command `npm run qualify -- --variant=universal --require=alpha`.

The universal alpha gate passed on 2026-12-28. Local `dist/fuel-guard-0.9.4-universal-picker.zip` has SHA-256 `61c94236902c83751c5542dc540c4edbd046be51037f958f4a7658303dc0ec8d`.

- 262 functional passes, two Unix-only skips, 50 incident checks, 22 stress passes, 389 quota replays and all 16 deliberate mutations detected.
- The burst delivered exactly once to 48 recipients. Latency in milliseconds was 1,563 median, 1,790 p95 and 1,844 maximum, with zero lock or quota timeouts.
- Handoff stress covered 160 ledgers, 960 merge orders and 5,760 previews. All four target packages and the universal package passed. Upgrade, reset and 24 first-use cases passed, including 0.9.0 through 0.9.3 rollback after intervening usage.
- A separate SHA-256 check and extraction passed all 17 forecast tests and the 168 histories against the packaged code.
- A disposable Windows Codex CLI 0.180.0-alpha.5.1 profile listed four skills and three untrusted hooks twice, passed status and doctor binding and launched all three PowerShell probes. Temporary PATH alias creation was skipped by the CLI. The read-only probe created no ledger.

No native Desktop trust, field accuracy, other operating system or stable eligibility is claimed. The live 0.9.3 profile was left in place. For review, use the [settings guide](settings.md) and the [independent checklist](beta-checklist.md).
