# R19-T036: Cat Gallery Failure Recovery (Refactored Applied Example)

This added activity complements [Day 20: Projects](../../20_projects.md) with a fixture-backed, paginated cat-breed gallery featuring failure recovery and stale-response protection. All records and SVG portraits are served locally with zero external API calls.

## Refactored Responsibility

Starting from a single-component implementation where page state, request sequencing, and simulated failures were coupled inside React state handlers, we extracted `createStaleSafePageLoader` and `createFixtureCatSource` into [catPageCoordinator.js](catPageCoordinator.js). The UI component in [example.jsx](example.jsx) only dispatches `loadPage(n)` / `retry()` and renders the resulting state snapshot without changing the external contract:

- **Page replacement**: Selecting `Page 1`, `Page 2`, or `Page 3` clears and replaces the visible breed cards (`2` per page).
- **Failure & retry**: `Page 2` fails deterministically on its first request, displays an error alert with `Retry Page 2`, and recovers cleanly when retried.
- **Stale-response guard**: Enabling `Slow Page 2 Race Fixture (450ms)`, clicking `Page 2`, and immediately clicking `Page 3` lets `Page 3` render first and ignores the late `Page 2` response (`Stale responses ignored: 1`).

## Run the example

```sh
npm ci
npx playwright install chromium
npm run dev
```

## Run the checks

```sh
node check.mjs
```
