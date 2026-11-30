# R19-T030 verification evidence

- Date: 2026-11-30
- Node: v26.13.1; npm: 11.20.0; Playwright: 1.65.1; Vite: 8.4.0.
- `npm ci`: passed; 25 packages audited, 0 vulnerabilities.
- Vite smoke check: `index.html` HTTP 200 and `/main.jsx` JSX transform HTTP 200; `node --check` passed for the browser runner and validator; `git diff --check` passed.
- Mutant inputs: valid name/email; empty name with valid email. Expected: first accepted and second rejected. Actual: the focused assertion passed on the correct validator and failed on the temporary `&&` to `||` mutant, as required; the temporary file was removed.
- Browser inputs: blank form; valid name with malformed email; corrected name and email on the same page. Expected: errors block submit, then one payload `{ "name": "Alex", "email": "alex@example.com" }` appears.
- Browser actual: Chromium was blocked before page assertions by this macOS execution environment: `MachPortRendezvousServer ... Permission denied (1100)` (Chromium exited with SIGTRAP). The browser interaction assertions therefore could not run here.
- Command: `node 11_Day_Events/applied-labs/r19-t030/check.mjs` (run from repository root). It performs the mutation test, starts and closes Vite and Chromium, then asserts the form interactions and rejects console/page errors.
