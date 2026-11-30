# Controlled events: one transition, two controls

Click **Increment** or press **ArrowUp** outside an editable field. Both controls use the same state transition. Other keys and key auto-repeat do not increment; typing in the notes field is an explicit focus boundary.

## Run

From this directory, run `pnpm install`, `pnpm exec playwright install chromium`, `pnpm dev`, then in another terminal run `pnpm check`.

The check launches and closes its own Vite server and browser, verifies the click, keyboard, irrelevant-key and typing cases, and saves its results in `work/R19-T042/evidence.json`.
