# Applied lab R19-T053: list and detail with one state owner

This is an added activity for [Day 16: Higher Order Component](../../16_higher_order_component.md). It is not one of the lesson's numbered exercises, and it does not fill in the lesson's empty Level 3.

A class component, `RecordBrowser`, owns the only piece of state: `selectedId`. It passes the records and a `select` callback to a list, and the selected record (or `null`) and a `clear` callback to a detail panel. Neither child holds state.

Both children are wrapped by a higher order component, `withRenderCount(Component, name)`. It returns a `PureComponent` class that renders the wrapped component and reports every commit under its name. Because the wrapper is pure and the list's props never change (`select` is a class field, so it is the same function on every render), the list does not re-render when the selection changes. The render counts give the check a way to prove that.

## Contract

- Selecting record B updates only the detail panel.
- Clearing the selection shows the detail panel's empty state.

## Reference comparison

[`expected.json`](expected.json) is the expected-result table. For each sequence of clicks it lists what the detail panel must say after every step and how many times each panel may update (list `0`, detail `1`, or `0` when the same record is picked twice).

`check.mjs` also contains a much simpler reference implementation, `referenceRun`: plain functions, no React, written separately from `example.jsx`. The check compares the table with the reference first, then compares the page with both after every step. It also requires the list's markup to be byte-for-byte unchanged.

| Steps | Detail panel after the last step | List updates | Detail updates per step |
| --- | --- | --- | --- |
| none | No record selected | 0 | 0 |
| Finland, Japan | Japan / Capital: Tokyo | 0 | 1, 1 |
| Japan, clear | No record selected | 0 | 1, 1 |
| Japan, Japan | Japan / Capital: Tokyo | 0 | 1, 0 |
| Kenya, clear, Finland | Finland / Capital: Helsinki | 0 | 1, 1, 1 |

## Files

- `example.jsx`: fixture records, the HOC, the two presentational panels and the state owner
- `expected.json`: the expected-result table
- `check.mjs`: Playwright check with the reference implementation. It bundles the example with esbuild, serves it on `127.0.0.1`, drives Chromium, and fails on any assertion or any console or page error.

## Run it

From the repository root:

```bash
cd 16_Higher_Order_Component/applied-labs/r19-t053 && npm ci && npx playwright install chromium && cd -
node 16_Higher_Order_Component/applied-labs/r19-t053/check.mjs
```

The command exits with a non-zero code if any test fails. Results, tool versions and expected versus actual values are written to `work/R19-T053/`.

To try it in a browser: `node 16_Higher_Order_Component/applied-labs/r19-t053/check.mjs --serve`.
