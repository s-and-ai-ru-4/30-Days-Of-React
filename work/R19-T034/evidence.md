# R19-T034 Check Evidence

## Environment

- Node.js: `v26.14.0`
- npm: `11.21.3`
- React / React DOM: `18.3.1`
- Vite: `7.3.8`
- Playwright: `1.65.1` (Chromium Headless Shell `159.0.8154.6`, v1255)
- Check command: `node 29_explore/applied-labs/r19-t034/check.mjs`

## Expected vs Actual Results

| Case | Inputs / Sequence | Expected | Actual |
| --- | --- | --- | --- |
| Pure invariant & navigation helpers | `DEFAULT_ITEMS`, `selectedId = null`, `'beta'`, `[]`, `findNextEnabledId` | Disabled `'beta'` resolves to `None`; empty list resolves to `None`; `ArrowDown` skips disabled item | Passed (4 unit checks) |
| Initial render | Local fixture (`Alpha`, `Beta (Disabled)`, `Gamma`), `selectedId = null` | `Selected: None`, 0 `aria-selected="true"` options, `Invariant: PASS` | Passed |
| Keyboard selection | `ArrowDown` + `Enter`, then `ArrowDown` + `Space` | Selects `Alpha`, skips disabled `Beta`, activates and selects `Gamma` | Passed (2 checks) |
| Disabled item click | Forced click on `Beta (Disabled)` (`aria-disabled="true"`) | `aria-selected="false"` on `Beta`; `Gamma` remains selected; `Invariant: PASS` | Passed |
| Controlled updates | Click `Controlled: Select Alpha`, then `Controlled: Clear` | Updates immediately to `Alpha`, then `None` | Passed (2 checks) |
| Empty list & restore | Click `Load Empty List`, then `Restore Sample List` | Empty list shows `No items available` with `Selected: None`; restore shows 3 options | Passed (2 checks) |
| Runtime errors | Browser `console` error & `pageerror` listeners | Zero errors, exit code `0` | `R19-T034 PASS: 12 contract & invariant checks passed.` (exit code `0`) |
