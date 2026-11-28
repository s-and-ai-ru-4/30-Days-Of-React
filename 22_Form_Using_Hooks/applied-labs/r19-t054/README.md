# Applied lab R19-T054: subscribe with useEffect and clean up

This is an added activity for [Day 22: Forms Using Hooks](../../22_form_using_hooks.md). It is not one of the lesson's numbered exercises.

A small form, built with `useState` controlled inputs like the lesson's examples, picks a channel (`news` or `sports`) and toggles a feed on and off. The feed subscribes to an event source in `useEffect` and returns the unsubscribe function as the cleanup. The event source is injected and can report exactly which listeners are attached, so the check can count them.

The app runs inside `StrictMode`. In development React mounts, unmounts and remounts each effect once, so a missing cleanup shows up as a second listener on the first render.

## Contract

- Changing the channel (the effect's dependency) removes the old subscription before the new one is added.
- Unmounting the feed leaves zero active listeners.

## The invariant

After every operation:

- If the feed is shown, the source has exactly one listener, on the selected channel: `{ [channel]: 1 }`. If it is hidden, the source has none: `{}`.
- The feed lists exactly the messages sent on the selected channel since that channel was selected or the feed was shown, in order. Messages on other channels never appear.

`check.mjs` keeps a small model of this invariant. After each operation it compares the page and `activeListeners()` with the model.

| Operations | Expected at the end |
| --- | --- |
| emit news n1, switch to sports, emit news n2, emit sports s1 | listeners `{ sports: 1 }`, messages `[s1]` |
| emit news n1, hide, emit news n2 | listeners `{}`, no feed, no errors |
| 14-step mix of emits, switches, hide and show | model and page agree after every step |
| emit news n1, select news again, emit news n2 | listeners `{ news: 1 }`, messages `[n1, n2]` |
| Send "hello", then Send a blank draft | messages `[hello]` |

## Files

- `example.jsx`: the event source, the `ChannelFeed` component with its effect, and the form
- `check.mjs`: Playwright check with the invariant model. It bundles the example with esbuild, serves it on `127.0.0.1`, drives Chromium, and fails on any assertion or any console or page error.

## Run it

From the repository root:

```bash
cd 22_Form_Using_Hooks/applied-labs/r19-t054 && npm ci && npx playwright install chromium && cd -
node 22_Form_Using_Hooks/applied-labs/r19-t054/check.mjs
```

The command exits with a non-zero code if any test fails. Results, tool versions and expected versus actual values are written to `work/R19-T054/`.

To try it in a browser: `node 22_Form_Using_Hooks/applied-labs/r19-t054/check.mjs --serve`.
