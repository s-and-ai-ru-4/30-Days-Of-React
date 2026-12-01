# R19-T038 Check Evidence

## Environment

- Node.js: `v26.14.0`
- npm: `11.21.3`
- React / React DOM: `18.3.1`
- Vite: `7.3.8`
- Playwright: `1.65.1` (Chromium Headless Shell `159.0.8154.6`, v1255)
- Check command: `node 25_Custom_Hooks/applied-labs/r19-t038/check.mjs`

## Expected vs Actual Results

| Case | Inputs / Sequence | Expected | Actual |
| --- | --- | --- | --- |
| Explicit parser unit checks | `parseExplicitToggleInput('   ')`, `'maybe'`, `' TRUE '`, `'false'` | Empty & `'maybe'` fail with explicit errors; `' TRUE '` & `'false'` parse cleanly | Passed (3 unit checks) |
| Initial render | `Panel A` (`false`), `Panel B` (`true`) | `Status: OFF` on Panel A, `Status: ON` on Panel B | Passed |
| Empty & invalid failure states | Submit empty `""`, then `"maybe"` in Panel A `Apply` | Inline `role="alert"` errors appear on Panel A; Panel A remains `OFF` and Panel B remains `ON` | Passed (2 checks) |
| In-session recovery | Submit `"true"` in Panel A `Apply` without reload | Error clears (`0` alerts); Panel A updates to `Status: ON`; Panel B stays `ON` | Passed |
| Panel isolation & set/reset | Toggle Panel A, `Set ON` + `Reset` on Panel A, `Set OFF` + `Reset` on Panel B | Toggling Panel A leaves Panel B `ON`; `Reset` restores initial values (`OFF` / `ON`) | Passed |
| Runtime errors | Browser `console` error & `pageerror` listeners | Zero errors, exit code `0` | `R19-T038 PASS: 8 failure-and-recovery and isolation checks passed.` (exit code `0`) |
