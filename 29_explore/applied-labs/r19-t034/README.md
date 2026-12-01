# R19-T034: Selectable List Component Contract

This added activity complements [Day 29: Explore](../../29_explore.md) with a compact, testable `SelectableList` component contract and state/invariant verification matrix. All data is local (`DEFAULT_ITEMS`).

## Contract & Invariant

**Invariant (`resolveSelectionInvariant`):**
Across any sequence of keyboard, pointer, controlled-prop, or empty-list operations:
1. If `items` is empty or no enabled item matches `selectedId`, the resolved selection is `null` (`Selected: None`) and zero options have `aria-selected="true"`.
2. A disabled item (`disabled: true`, `aria-disabled="true"`) cannot be selected by clicking or keyboard navigation (`ArrowDown`/`ArrowUp` skip disabled items).
3. Controlled `selectedId` updates from the parent immediately synchronize `aria-selected` and the rendered summary output.

## Test Matrix

| Case | Input / Operation | Expected Output |
| --- | --- | --- |
| Initial | 3 items (`Alpha`, `Beta (Disabled)`, `Gamma`), `selectedId = null` | `Selected: None`, `Invariant: PASS` |
| Keyboard selection | `ArrowDown` + `Enter`, then `ArrowDown` + `Space` | Selects `Alpha`, skips disabled `Beta`, selects `Gamma` |
| Disabled item | Click `Beta (Disabled)` | `aria-disabled="true"`, `aria-selected="false"`, `Gamma` remains selected |
| Controlled update | Click `Controlled: Select Alpha`, then `Controlled: Clear` | Updates immediately to `Alpha`, then `None` |
| Empty list | Click `Load Empty List` | Shows `No items available`, 0 options, `Selected: None`, `Invariant: PASS` |

## Run the example

```sh
npm ci
npx playwright install chromium
npm run dev
```

## Run the browser check

```sh
node check.mjs
```

The check launches the local Vite app and headless Chromium, runs the unit and browser contract checks, rejects any console/page errors, closes both processes, and exits non-zero if any assertion fails.
