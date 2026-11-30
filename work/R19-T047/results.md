# R19-T047 check results

Command: `node 26_Context/applied-labs/r19-t047/check.mjs`  
Ran at: 2026-11-28T09:28:29.863Z

## Tool versions

- node: v26.13.1
- react: 18.3.1
- react-dom: 18.3.1
- esbuild: 0.28.2
- @playwright/test: 1.65.1
- chromium: 159.0.8154.6

## Results

| Test | Input | Expected | Actual | Status |
| --- | --- | --- | --- | --- |
| contract: toggling root theme updates all consumers within the provider | `"click \"Toggle Root Theme\""` | `{"root1":"dark","root2":"dark"}` | `{"root1":"dark","root2":"dark"}` | pass |
| contract: independently provided subtree maintains its own state across root toggles | `"toggle root theme twice, then toggle nested theme"` | `{"nestedRemainsIsolated":true}` | `{"nestedIndependent":true}` | pass |
| contribution focus: demonstrates error state on empty/invalid input and recovers on valid input without restart | `["submit empty string \"\"","submit invalid \"neon\"","submit valid \"solarized\""]` | `"error alert appears on invalid, clears and updates theme on valid"` | `{"recoveredTheme":"solarized","alertDismissed":true}` | pass |
