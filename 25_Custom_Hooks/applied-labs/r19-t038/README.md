# R19-T038: `useToggle` Failure-and-Recovery Lab

This added activity complements [Day 25: Custom Hooks](../../25_custom_hooks.md) by implementing `useToggle` across two independent panels (`Panel A` and `Panel B`) with explicit failure and in-session recovery behavior.

## Stable Interface & Recovery Contract

```js
const { value, error, toggle, setTrue, setFalse, setValue, reset, applyRawInput } =
  useToggle(initialValue)
```

1. **Panel isolation**: Toggling, setting, resetting, or submitting an invalid value in `Panel A` never modifies `Panel B`.
2. **Failure / empty state**: Submitting an empty string (`""`) or invalid command (`"maybe"`) in `Apply` renders an inline `role="alert"` error via [toggleContract.js](toggleContract.js) while preserving the previous boolean state.
3. **In-session recovery**: Entering a valid `"true"` or `"false"` command (or using `Toggle` / `Set ON` / `Set OFF` / `Reset`) in the same session clears the error and applies the requested state without reloading.

## Run the example

```sh
npm ci
npx playwright install chromium
npm run dev
```

## Run the checks

```sh
node check.mjs
```
