# Theme context scope

Toggle a nested consumer while an independently provided subtree keeps its own theme.

This is a new applied activity, separate from the lesson's original numbered exercises.

## Run

From the repository root: `npm --prefix 26_Context/applied-labs/r19-t059 ci`, then `npm --prefix 26_Context/applied-labs/r19-t059 run dev`.

## Check

Install the pinned dependencies and Chromium with `npm --prefix 26_Context/applied-labs/r19-t059 ci` and `npx --prefix 26_Context/applied-labs/r19-t059 playwright install chromium`, then run `node 26_Context/applied-labs/r19-t059/check.mjs`. The check starts and closes its own app server and browser, uses local fixtures, rejects browser errors, and saves evidence to `work/R19-T059/`.
