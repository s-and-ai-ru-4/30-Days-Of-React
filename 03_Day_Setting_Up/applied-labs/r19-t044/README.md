# JSX escaping and a product card

The description is a normal string child in JSX, so React displays `<script>alert(1)</script>` as text. `ProductImage` is the extracted, named responsibility for the image and its useful alternative text; the visible card contract remains the same.

## Run

From this directory, run `pnpm install`, `pnpm exec playwright install chromium`, `pnpm dev`, then in another terminal run `pnpm check`.

The check captures the expected product output, verifies that script-like text stays inert, checks the image alternative text, and saves the results under `work/R19-T044/`.
