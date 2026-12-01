# R19-T036 Check Evidence

## Environment

- Node.js: `v26.14.0`
- npm: `11.21.3`
- React / React DOM: `18.3.1`
- Vite: `7.3.8`
- Playwright: `1.65.1` (Chromium Headless Shell `159.0.8154.6`, v1255)
- Check command: `node 20_projects/applied-labs/r19-t036/check.mjs`

## Expected vs Actual Results

| Case | Inputs / Sequence | Expected | Actual |
| --- | --- | --- | --- |
| Extracted coordinator unit checks | `createStaleSafePageLoader` with `createFixtureCatSource` | Page 1 loads; Page 2 fails once and succeeds on `retry()`; slow Page 2 response after fast Page 3 is marked `stale: true` and discarded | Passed (3 unit checks) |
| Browser initial load & page replacement | Initial Page 1 (`Abyssinian`, `Aegean`), then click `Page 3` | Replaces cards with `Chartreux`, `Cornish Rex`; `Active page: 3 / 3` | Passed (2 checks) |
| Failure & retry recovery | Click `Page 2` -> alert shown -> click `Retry Page 2` | First attempt enters `Status: error`; retry renders `Bengal`, `Birman` | Passed |
| Stale response guard in browser | Enable `Slow Page 2 Race Fixture (450ms)`, click `Page 2` then `Page 3` | Page 3 renders immediately; after 450ms `Stale responses ignored: 1` and Page 3 cards remain displayed | Passed |
| Runtime errors | Browser `console` error & `pageerror` listeners | Zero errors, exit code `0` | `R19-T036 PASS: 7 pagination, retry, and stale-guard checks passed.` (exit code `0`) |
