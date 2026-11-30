# R19-T049 check results

Command: `node 14_Day_Component_Life_Cycles/applied-labs/r19-t049/check.mjs`  
Ran at: 2026-11-30T13:34:34.524Z

## Tool versions

- node: v26.13.1
- react: 18.3.1
- react-dom: 18.3.1
- esbuild: 0.28.2
- @playwright/test: 1.65.1

## Results

| Test | Input | Expected | Actual | Status |
| --- | --- | --- | --- | --- |
| contract: 200 success fixture loads data without live network | `{"scenario":"success"}` | `{"breedsCount":3,"firstBreed":"Abyssinian"}` | `{"breedsCount":3,"firstBreed":"Abyssinian"}` | pass |
| contract: rejected request shows error alert and Retry button — no content visible | `{"scenario":"failure"}` | `{"alertVisible":true,"retryVisible":true}` | `{"alertVisible":true,"retryVisible":true}` | pass |
| regression focus: decisive condition — alert is shown ONLY on error status, not on success | `{"scenario":"success"}` | `"zero alert elements on successful load"` | `{"alertOnSuccess":0}` | pass |
| contract: retry recovers from failure to success | `{"scenario":"retry-success","steps":["load fails","click Retry"]}` | `{"breedsCount":3}` | `{"breedsCount":3}` | pass |
