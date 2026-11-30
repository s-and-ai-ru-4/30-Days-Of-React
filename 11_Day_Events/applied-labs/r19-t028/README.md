# R19-T028: Controlled form validation

This added activity practices React's controlled inputs and `onChange`/`onSubmit` event handling from [Day 11: Events](../../11_events.md). It keeps the name and email in component state, prevents the browser's default form navigation, shows inline errors, and clears each error as its field becomes valid. A successful submit trims the name, trims and lowercases the email, and displays exactly one normalized payload for that submission.

## Run the example

From this directory:

```sh
npm ci
npx playwright install chromium
npm run dev
```

Open the local URL printed by Vite. Submit the empty form to see both errors. Enter a name and an invalid email to see the email error remain. Correct the email and submit again without reloading to see the normalized payload.

## Run the browser check

After the setup above, run:

```sh
node check.mjs
```

The check starts the local app and a headless Chromium browser, verifies empty and invalid-email submissions are blocked, corrects the inputs in the same page session, checks the normalized payload and single submission count, rejects browser console/page errors, and closes both processes. It exits nonzero when an assertion fails.
