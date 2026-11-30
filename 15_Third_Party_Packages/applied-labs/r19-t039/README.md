# Adapting a third-party display component

`StatusAdapter` translates the application's `value` prop into a package-facing label and tone. `ThirdPartyBadge` is a local stub for the small third-party display component, making its prop boundary testable without a live API. Empty or whitespace-only values become **No value provided**.

## Run

From this directory, run `pnpm install`, `pnpm exec playwright install chromium`, `pnpm dev`, then in another terminal run `pnpm check`.

The browser check asserts the known value, empty fallback and three bounded input sizes (8, 64 and 256 characters). It reports rendered character counts and React render counts, without imposing a speed threshold; evidence is saved under `work/R19-T039/`.
