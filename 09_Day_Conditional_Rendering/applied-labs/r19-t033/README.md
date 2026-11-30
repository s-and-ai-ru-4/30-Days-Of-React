# R19-T033: Conditional result views

This added activity practices conditional rendering from [Day 9: Conditional Rendering](../../09_conditional_rendering.md). Choose `loading`, `empty`, `success`, or `error`; each state renders one state-specific message or result list.

| Input state | Expected view | Expected output |
| --- | --- | --- |
| `loading` | Message | Loading results. |
| `empty` | Message | No results. |
| `success` | Result list | Component reuse; Conditional rendering |
| `error` | Message | Could not load results. |

The page includes an independent expected-result reference table. The Playwright check compares that table with a separate expected map and then checks the actual view for each state.

## Run the example and check

From this directory, run `npm ci`, then `npx playwright install chromium`, then `npm run dev`. To run the browser check after setup, run `node check.mjs`. It starts and closes the local app and Chromium, checks that exactly one state view appears for each input, compares the view to the reference, and rejects console/page errors. Assertion failures exit nonzero.
