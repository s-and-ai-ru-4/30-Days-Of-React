# Applied lab R19-T055: quantity control with a zero lower bound

This is an added activity for [Day 8: States](../../08_states.md). It is not one of the lesson's numbered exercises.

A class component keeps a `quantity` in state and changes it only through `setState`, as the lesson shows. Increment adds one. Decrement subtracts one but never goes below zero.

## Contract

- Two increments followed by one decrement shows `1`.
- Decrement at `0` stays at `0`.

## Making it deterministic

The quantity is saved to a storage object that is passed in as a prop. By default it is an in-memory store created fresh for every page, so nothing carries over between runs. The check injects a seeded store through `window.__LAB__.storageSeed` and reads back every write the component made.

A stored value that is missing, negative or not a whole number (`"-4"`, `"abc"`) starts the control at `0`.

The inputs and expected values are in [`fixtures.json`](fixtures.json). For each sequence the check records the value shown after every click and the storage writes, then compares them with the fixture. A final test runs every fixture twice, each time in a fresh browser context, and requires both transcripts to be identical.

| Start (stored) | Clicks | Shown after each click |
| --- | --- | --- |
| none | `+ + -` | `1, 2, 1` |
| none | `- -` | `0, 0` |
| `"2"` | `- - - +` | `1, 0, 0, 1` |
| `"-4"` | `- +` | `0, 1` |
| `"abc"` | `+` | `1` |

## Files

- `example.jsx`: the component, the pure `nextQuantity` rule it uses, and the injectable storage
- `fixtures.json`: inputs and expected results
- `check.mjs`: Playwright check. It bundles the example with esbuild, serves it on `127.0.0.1`, drives Chromium, and fails on any assertion or any console or page error.

## Run it

From the repository root:

```bash
cd 08_Day_States/applied-labs/r19-t055 && npm ci && npx playwright install chromium && cd -
node 08_Day_States/applied-labs/r19-t055/check.mjs
```

The command exits with a non-zero code if any test fails. Results, tool versions and expected versus actual values are written to `work/R19-T055/`.

To try the control in a browser: `node 08_Day_States/applied-labs/r19-t055/check.mjs --serve`.
