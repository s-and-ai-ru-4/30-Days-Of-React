# Gallery failure recovery

Use local fixtures to replace pages, retry a failure, and ignore stale responses.

This is a new applied activity, separate from the lesson's original numbered exercises.

## Run

From the repository root: `npm --prefix 20_projects/applied-labs/r19-t058 ci`, then `npm --prefix 20_projects/applied-labs/r19-t058 run dev`.

## Check

Install the pinned dependencies and Chromium with `npm --prefix 20_projects/applied-labs/r19-t058 ci` and `npx --prefix 20_projects/applied-labs/r19-t058 playwright install chromium`, then run `node 20_projects/applied-labs/r19-t058/check.mjs`. The check starts and closes its own app server and browser, uses local fixtures, rejects browser errors, and saves evidence to `work/R19-T058/`.
