# R19-T035 Check Evidence

## Environment

- Node.js: `v26.14.0`
- npm: `11.21.3`
- React / React DOM: `18.3.1`
- Vite: `7.3.8`
- Playwright: `1.65.1` (Chromium Headless Shell `159.0.8154.6`, v1255)
- Check command: `node 25_Custom_Hooks/applied-labs/r19-t035/check.mjs`

## Expected vs Actual Results

| Case | Inputs / Sequence | Expected | Actual |
| --- | --- | --- | --- |
| Deterministic fixture helpers | Two `createToggleFixtureEnv()` instances, `createDeterministicClock(100, 25)`, `createMemoryStorage({ k: 'v' })` | Identical snapshots and deterministic tick progression (`100`, `125`) | Passed (2 unit checks) |
| Panel isolation & explicit set/reset (Run 1) | `Panel A`: Toggle -> Set OFF -> Set ON -> Reset; `Panel B`: Set OFF -> Reset | Toggling `Panel A` keeps `Panel B` at `Status: ON` and `Last transition tick: 0`; final state `OFF`/`ON` | Passed |
| Isolated Run 2 agreement | Repeat exact sequence in a second fresh Playwright `browser.newContext()` | Run 1 and Run 2 produce identical final state, timestamps, and storage snapshot `{"toggle:panel-a":"false","toggle:panel-b":"true"}` | Passed |
| Runtime errors | Browser `console` error & `pageerror` listeners | Zero errors, exit code `0` | `R19-T035 PASS: 5 deterministic fixture & isolation checks passed.` (exit code `0`) |
