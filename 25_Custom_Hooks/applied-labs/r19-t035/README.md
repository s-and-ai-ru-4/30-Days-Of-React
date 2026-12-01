# R19-T035: `useToggle` Deterministic Fixture Lab

This added activity complements [Day 25: Custom Hooks](../../25_custom_hooks.md) by implementing a reusable `useToggle` hook with injected time (`clock.now`) and storage (`createMemoryStorage`) dependencies across two independent panels (`Panel A` and `Panel B`).

## Stable Interface (`useToggle`)

```js
const { value, toggle, setTrue, setFalse, setValue, reset, lastUpdatedAt } =
  useToggle(initialValue, { storageKey, storage, now })
```

## Deterministic Fixtures & Isolation

- `createMemoryStorage()` isolates persisted toggle state per run in memory instead of touching global `localStorage`.
- `createDeterministicClock()` supplies repeatable transition timestamps starting at `1700000000000` (+`1000` per transition).
- Toggling or updating Panel A never alters Panel B's state or transition tick.
- `check.mjs` executes the exact interaction sequence in two separate Playwright browser contexts and asserts that both runs produce identical DOM state, timestamps, and storage snapshots.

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
