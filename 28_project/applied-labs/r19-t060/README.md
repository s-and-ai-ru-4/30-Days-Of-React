# Course base paths

Serve under /course/, load a local asset and known route, then refresh the detail URL.

This is a new applied activity, separate from the lesson's original numbered exercises.

## Run

From the repository root: `npm --prefix 28_project/applied-labs/r19-t060 ci`, then `npm --prefix 28_project/applied-labs/r19-t060 run dev`.

## Check

Install the pinned dependencies and Chromium with `npm --prefix 28_project/applied-labs/r19-t060 ci` and `npx --prefix 28_project/applied-labs/r19-t060 playwright install chromium`, then run `node 28_project/applied-labs/r19-t060/check.mjs`. The check starts and closes its own app server and browser, uses local fixtures, rejects browser errors, and saves evidence to `work/R19-T060/`.
