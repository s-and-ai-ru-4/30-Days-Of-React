# R19-T033 check evidence

## Tool versions and setup

- Node.js: `v26.13.1`
- npm: `11.20.0`
- Vite: `7.3.8`
- React / React DOM: `18.3.1`
- Playwright: `1.65.1` (resolved by the committed lockfile)
- `npm ci`: passed; 22 packages audited, 0 vulnerabilities.
- `node --check check.mjs`: passed.
- Local app smoke check: Vite started; `/` returned HTTP 200 and Vite transformed the React entry and example modules.

## Inputs and expected versus actual

| State | Expected | Actual |
| --- | --- | --- |
| `loading` | One message: `Loading results.` | Server/JSX transform succeeded; browser assertions did not run. |
| `empty` | One message: `No results.` | Browser assertions did not run. |
| `success` | One result list with `Component reuse` and `Conditional rendering`. | Browser assertions did not run. |
| `error` | One message: `Could not load results.` | Browser assertions did not run. |

`node check.mjs` was attempted with the installed Google Chrome binary. The Playwright browser process exited with `SIGABRT` before assertions, matching the macOS process-launch restriction seen on the other task. No browser assertion result is claimed here.
