# Performance audit — incomplete measurement

One matched Node/Vitest microbenchmark was collected for the trade-up eligibility grouping used by feature-unlock checks. No browser performance trace has been collected in this pass. The implementation therefore makes **no claim** to resolve the reported one to two second freezes. Production build duration and chunk size are not interaction latency measurements.

## Matched JavaScript benchmark

Fifteen repetitions per inventory size on the same machine, before and after replacing per-item array copying with in-place grouping. Values are milliseconds for `getTradeUpEligibleProgress`, not complete navigation or main-thread frame blocking. With 15 samples, the reported p95 is the highest observed sample.

| Inventory | Before median | Before p95/worst | After median | After p95/worst |
|---:|---:|---:|---:|---:|
| 100 | 0.250 | 2.768 | 0.274 | 3.476 |
| 400 | 0.836 | 4.569 | 0.226 | 0.375 |
| 1,000 | 1.838 | 5.157 | 0.285 | 0.542 |

The 100-item results are within run noise. At 1,000 items, median fell about 85% and the worst sample about 90%. The benchmark used synthetic eligible instances and a warm Vitest process, so it does not establish a gameplay frame improvement. The grouping was quadratic from repeatedly spreading a growing array; it is now linear. The function's returned groups and save state are unchanged.

## Environment and browser coverage

- Windows, Node 24.18.0, Playwright 1.64.1, Vite 8.3.8. The environment reports 16 logical processors and `AMD64 Family 25 Model 68 Stepping 1`; exact model and physical RAM could not be read through its restricted CIM interface.
- System Chrome is installed and can run Playwright with the local server outside the isolated sandbox.
- Bundled Chromium and Firefox installation failed: `getaddrinfo ENOTFOUND cdn.playwright.dev`.
- A production preview served at `http://127.0.0.1:4174/`, but a full Playwright pass against it did not complete because the first journey timed out under the current browser environment. No production interaction timings or trace are claimed.

## Observed code paths requiring profiling

- `GameProvider.tsx` schedules a synchronous `saveGame` after 650 ms of state inactivity and also saves on hide/unload. This is a candidate for long tasks, not a confirmed root cause.
- `getCareerUpgradeEffect` scans all 95 definitions per query. Its real frame cost has not been measured.
- CSWEAR, Inventory, and transaction history should be profiled with 100, 400, and 1,000 items under a production build before optimization decisions.

## Remaining work

Collect production and Vite development traces for the scenarios in the brief, React render profiles, main-thread long tasks, operation completion times, memory trends, and matched median/p95/worst before-and-after samples. Separate financial save timing from UI rendering. Run Firefox once browser installation is available. The extended session and leak audit remain open.
