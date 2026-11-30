# R19-T032 check evidence

## Tool versions and setup

- Node.js: `v26.13.1`
- npm: `11.20.0`
- Vite: `7.3.8`
- React / React DOM: `18.3.1`
- Playwright: `1.65.1` (resolved by the committed lockfile)
- `npm ci`: passed; 22 packages audited, 0 vulnerabilities.
- `node --check check.mjs`: passed.
- Local app smoke check: Vite started in 49 ms; `/` returned HTTP 200 and `/main.jsx` returned transformed JSX.

## Inputs and expected versus actual

| Input | Expected | Actual |
| --- | --- | --- |
| `pending`, `success`, `error` | Visible labels `Pending`, `Success`, and `Error`. | App server/JSX transform succeeded; browser assertions did not run. |
| Empty string | `Unknown status`. | Browser assertions did not run. |
| ` pending` | `Unknown status` (no trimming). | Browser assertions did not run. |
| `Pending` | `Unknown status` (case-sensitive boundary). | Browser assertions did not run. |
| `other` | `Unknown status`. | Browser assertions did not run. |

`node check.mjs` was attempted. Installing Playwright's headless Chromium failed with `ENOSPC` while the machine's disk was full. Retrying with the installed Google Chrome binary reached browser launch, but the child process exited with `SIGABRT` before the form assertions. The check script remains configured to install and use Playwright Chromium in a normal environment; no browser assertion result is claimed here.
