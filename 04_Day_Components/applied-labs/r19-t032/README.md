# R19-T032: Reusable status badge

This added activity practices making one reusable React component, as introduced in [Day 4: Components](../../04_components.md). `StatusBadge` renders visible text for `pending`, `success`, and `error`, and renders `Unknown status` for every other input.

## Exact boundary

Only the exact lowercase strings `pending`, `success`, and `error` are recognized. The component does not trim or change case. An empty string, whitespace-padded value, differently cased value, missing value, or any other value uses the fallback. This makes the input boundary explicit and keeps invalid/empty values safe.

## Run the example

From this directory, run `npm ci`, then `npx playwright install chromium`, then `npm run dev`. Open the local URL printed by Vite. The three known examples are shown together; edit the input to see the exact boundary and fallback.

## Run the browser check

After setup, run `node check.mjs`. It starts and closes the local app and Chromium, asserts the three visible labels plus empty, padded, differently cased, and unknown inputs, rejects console/page errors, and exits nonzero on a failed assertion.
