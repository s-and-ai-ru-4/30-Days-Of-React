# Fixture-backed task board

This small local task board supports adding, completing and filtering tasks. Blank or whitespace-only titles are rejected with an accessible status message. The automated check adds two tasks, completes one and confirms that the completed filter shows only that task.

The check also inverts the completion predicate in a temporary in-memory copy of the filter function. The same focused assertion passes for the real function and fails for that one-line mutant.

## Run

From this directory, run `pnpm install`, `pnpm exec playwright install chromium`, `pnpm dev`, then in another terminal run `pnpm check`.

The check launches and closes its own server and browser and saves its expected/actual results and tool version under `work/R19-T040/`.
