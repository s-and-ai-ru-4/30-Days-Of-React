# Stable list keys

Edit a record and move it; its value stays with its stable ID.

This is a new applied activity, separate from the lesson's original numbered exercises.

## Run

From the repository root: `npm --prefix 06_Day_Map_List_Keys/applied-labs/r19-t056 ci`, then `npm --prefix 06_Day_Map_List_Keys/applied-labs/r19-t056 run dev`.

## Check

Install the pinned dependencies and Chromium with `npm --prefix 06_Day_Map_List_Keys/applied-labs/r19-t056 ci` and `npx --prefix 06_Day_Map_List_Keys/applied-labs/r19-t056 playwright install chromium`, then run `node 06_Day_Map_List_Keys/applied-labs/r19-t056/check.mjs`. The check starts and closes its own app server and browser, uses local fixtures, rejects browser errors, and saves evidence to `work/R19-T056/`.
