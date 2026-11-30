# Added activity: controlled form validation

This standalone Day 11 activity uses labelled name and email fields with inline errors. Blank names and invalid email addresses block submission; a valid retry displays one normalized payload (trimmed name and lowercase, trimmed email) without restarting the page.

Run `npm ci`, then `npx playwright install chromium` once, then `node check.mjs`. The browser check starts and stops the local Vite server, exercises invalid input and recovery, and checks page and console errors. It also tests the validation rule against a temporary one-line `&&` to `||` mutant; the focused invalid-input assertion must fail on that mutant.

All data stays in the browser. This is an added activity, not an original numbered exercise.
