# Deriving a total from props

`PaidTotal` receives invoice records as props and derives the paid total during render. The owning component applies state changes with `map` and object spreads, leaving the frozen source records untouched. The check verifies the 15 starting total and follows three payment-state changes to show the invariant still holds.

## Run

From this directory, run `pnpm install`, `pnpm exec playwright install chromium`, `pnpm dev`, then in another terminal run `pnpm check`.

The check starts and closes its own server and browser and saves inputs, expected results, actual results and the Node version in `work/R19-T043/evidence.json`.
