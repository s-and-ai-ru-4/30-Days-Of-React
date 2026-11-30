# R19-T029 verification evidence

- Date: 2026-11-30
- Node: v26.13.1; npm: 11.20.0; Playwright 1.65.1; Vite 8.4.0.
- `npm ci`: passed; 25 packages audited, 0 vulnerabilities.
- Vite smoke check: `index.html` HTTP 200 and `/main.jsx` JSX transform HTTP 200; `node --check` for the runner and Vite config; `git diff --check` passed.
- Inputs exercised by the browser check: local 200 fixture at sizes 1, 10, and 25; rejected request; first failed request followed by retry success.
- Expected results: each successful size renders that many rows and reports the same operation count; rejection renders an alert without stale rows; retry renders the fixture result.
- Actual result: Chromium launch was blocked before page assertions by this macOS execution environment: `MachPortRendezvousServer ... Permission denied (1100)` (Chromium exited with SIGTRAP). The Vite app could not be browser-verified here.
- Command: `node 14_Day_Component_Life_Cycles/applied-labs/r19-t029/check.mjs` (run from repository root). The check launches and closes Vite and Chromium, asserts the cases above, and exits nonzero on failure.
