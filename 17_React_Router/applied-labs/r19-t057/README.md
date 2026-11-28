# Accessible route behavior

Open a known local detail, an unknown route, and use browser Back.

This is a new applied activity, separate from the lesson's original numbered exercises.

## Worked route example

Input: activate the accessible `View Ada Lovelace` link, whose URL is `/records/ada`. The app reads the pathname, extracts `ada`, and looks it up in the local record map. The intermediate lookup returns Ada's record. The output is a detail heading and role. `/records/missing` passes the same route parsing step but has no matching record, so the output is `Not found`. Browser Back returns to the previous home route.

## Run

From the repository root: `npm --prefix 17_React_Router/applied-labs/r19-t057 ci`, then `npm --prefix 17_React_Router/applied-labs/r19-t057 run dev`.

## Check

Install the pinned dependencies and Chromium with `npm --prefix 17_React_Router/applied-labs/r19-t057 ci` and `npx --prefix 17_React_Router/applied-labs/r19-t057 playwright install chromium`, then run `node 17_React_Router/applied-labs/r19-t057/check.mjs`. The check starts and closes its own app server and browser, uses local fixtures, rejects browser errors, and saves evidence to `work/R19-T057/`.
