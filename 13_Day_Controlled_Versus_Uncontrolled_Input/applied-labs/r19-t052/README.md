# Applied lab R19-T052: lookup form that ignores stale responses

This is an added activity for [Day 13: Uncontrolled Components](../../13_uncontrolled_input.md). It is not one of the lesson's numbered exercises.

The form reads its input through a ref (`React.createRef()`), the same uncontrolled pattern the lesson uses, and looks the id up through an injected `fetchUser(id)` function that returns a promise. Responses can come back in any order, and they can come back after the form has been removed from the page.

## Contract

- A slow response for A cannot overwrite a newer response for B.
- No state update happens after the component unmounts.

## The boundary

Each submit takes the next request number and stores it as `latestRequest`. When a response arrives it is applied only if both of these hold:

1. its request number is equal to `latestRequest` at the moment it resolves, and
2. the component is still mounted.

Equal applies, anything older is dropped, and a response that arrives after `componentWillUnmount` is dropped too. Dropped responses are reported to the `onEvent` prop as `ignored` with the reason `superseded` or `unmounted`, which is how the check proves no `setState` ran.

Empty and invalid input follow the same rule. The input is trimmed and lower-cased first. An empty value gives "Enter a user id." and anything that is not letters only (`ad@`, `ada 2`) gives "User ids use letters only." Neither sends a request. A rejected submit still takes a request number, so it also retires a request that was already in flight. The screen always answers the last thing the user submitted. A well-formed id that is not in the fixture (`zed`) is requested and shows "No user found for "zed"."

| Input sequence | Expected result |
| --- | --- |
| `ada`, `bob`; resolve bob, then ada | Bob Kahn; ada ignored (superseded) |
| `ada`, `bob`; resolve ada, then bob | still loading bob after ada; then Bob Kahn |
| delays ada 300 ms, bob 20 ms | Bob Kahn |
| `ada`; untick "Show lookup"; resolve ada | ada ignored (unmounted); nothing applied |
| `""` or `"   "` | "Enter a user id."; no request |
| `ad@` or `ada 2` | "User ids use letters only."; no request |
| `ada`, then empty; resolve ada | "Enter a user id." stays |
| `  ZED  ` | "No user found for "zed"." |

## Files

- `example.jsx`: the class components, the local user fixture, a delayed fetcher (default) and a manual fetcher the check resolves by hand
- `check.mjs`: Playwright check. It bundles the example with esbuild, serves it on `127.0.0.1`, drives Chromium, and fails on any assertion or any console or page error.

## Run it

From the repository root:

```bash
cd 13_Day_Controlled_Versus_Uncontrolled_Input/applied-labs/r19-t052 && npm ci && npx playwright install chromium && cd -
node 13_Day_Controlled_Versus_Uncontrolled_Input/applied-labs/r19-t052/check.mjs
```

The command exits with a non-zero code if any test fails. Results, tool versions and expected versus actual values are written to `work/R19-T052/`.

To try the form in a browser: `node 13_Day_Controlled_Versus_Uncontrolled_Input/applied-labs/r19-t052/check.mjs --serve`.
