# R19-T028 check evidence

## Environment

- Node.js: `v26.13.1`
- npm: `11.20.0`
- Vite: `7.3.8`
- React / React DOM: `18.3.1`
- Playwright: `1.65.1` (resolved by the committed lockfile)
- Check command: `node 11_Day_Events/applied-labs/r19-t028/check.mjs`

## Expected and actual

| Check | Expected | Actual |
| --- | --- | --- |
| Local app startup | Vite serves the lab at `http://127.0.0.1:4179/` | Started successfully (Vite reported ready in 55 ms). |
| Playwright browser launch and form assertions | Chromium opens the app, confirms both blank-field errors, confirms invalid email blocks submit, then confirms an in-place valid retry produces one normalized payload with no browser errors. | Not completed in this environment. macOS blocked the Playwright child process during Chromium startup: `bootstrap_check_in org.chromium.Chromium.MachPortRendezvousServer: Permission denied (1100)`. The runner exited nonzero before form assertions. |

The Playwright check is included and is designed to run after installing the lab dependencies and Chromium as described in its README. The browser startup restriction is environmental; no form assertion result is claimed here.

## Inputs used by the check

- Empty submit: name ``, email ``. Expected: both inline errors and submission count `0`.
- Recovery attempt: name `  Ada Lovelace  `, email ``. Expected: name error clears, email error remains, submission count stays `0`.
- Final valid retry: name `  Ada Lovelace  `, email `  ADA@EXAMPLE.COM  `. Expected: no inline errors, one payload `{"name":"Ada Lovelace","email":"ada@example.com"}`, submission count `1`.
