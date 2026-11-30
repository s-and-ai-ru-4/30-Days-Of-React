# Added activity: remote data states

This standalone Day 14 activity models loading, error, retry and successful data states. Its injected adapter uses local fixtures only: a successful response, a rejected request, and a retry that succeeds after one rejection.

Run `npm ci`, then `npx playwright install chromium` once, then `node check.mjs`. The check starts and stops Vite and Chromium. It checks each fixture and bounded input sizes of 1, 10 and 25, reporting the number of items processed rather than a speed target.

The lesson continues to describe class component lifecycle methods. This added activity demonstrates how a component responds as remote data moves through explicit states; it is not an original numbered exercise.
