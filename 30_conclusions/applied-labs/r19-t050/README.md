# Applied lab R19-T050: fixture-backed task board

This is an added activity for [Day 30: Conclusions](../../30_conclusions.md). The lesson has no numbered exercises, and this lab does not claim to be one.

It is a small capstone that uses things from earlier days: a controlled input, `useReducer` for all board changes, list rendering with keys, and conditional rendering. The starting tasks come from a local fixture, [`fixtures.json`](fixtures.json). The check can inject a different fixture through `window.__LAB__.fixture`.

## Contract

- Add two tasks, complete one, filter by Completed: exactly one task remains.
- A blank task title is rejected.

## Behaviour

- **Add.** The title is trimmed. An empty or whitespace-only title is not added. Instead an alert reads "Task title cannot be empty." and the input gets `aria-invalid="true"` and is described by the alert. The next valid add clears it.
- **Complete.** Each task is a labelled checkbox. Ticking it completes the task; unticking reopens it.
- **Filter.** All, Active and Completed are toggle buttons with `aria-pressed`.
- **Feedback.** A `role="status"` live region announces each change, for example `Added "Buy milk".`, `Completed "Buy milk".` and `Showing 1 completed task.`

| Start | Steps | Expected |
| --- | --- | --- |
| empty | add Buy milk, add Call Sam, complete Buy milk, filter Completed | one task: Buy milk |
| empty | add `""` or `"   "` | alert, no task added |
| fixture (3 tasks, 1 done) | filter All / Active / Completed | 3 / 2 / 1 |
| fixture | filter Completed, untick it, filter Active | Completed empty; Active 3 |

## Files

- `example.jsx`: the board and its reducer
- `fixtures.json`: the default starting tasks
- `check.mjs`: Playwright check. It bundles the example with esbuild, serves it on `127.0.0.1`, drives Chromium, and fails on any assertion or any console or page error.

## Run it

From the repository root:

```bash
cd 30_conclusions/applied-labs/r19-t050 && npm ci && npx playwright install chromium && cd -
node 30_conclusions/applied-labs/r19-t050/check.mjs
```

The command exits with a non-zero code if any test fails. Results, tool versions and expected versus actual values are written to `work/R19-T050/`.

To try the board in a browser: `node 30_conclusions/applied-labs/r19-t050/check.mjs --serve`.
