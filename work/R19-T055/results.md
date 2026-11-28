# R19-T055 check results

Command: `node 08_Day_States/applied-labs/r19-t055/check.mjs`  
Ran at: 2026-11-28T06:16:33.457Z

## Tool versions

- node: v26.0.0
- react: 18.3.1
- react-dom: 18.3.1
- esbuild: 0.28.2
- @playwright/test: 1.65.1
- chromium: 159.0.8154.6

## Results

| Test | Input | Expected | Actual | Status |
| --- | --- | --- | --- | --- |
| contract: two increments then one decrement | `{"storageSeed":{},"ops":["+","+","-"]}` | `{"shown":[1,2,1],"writes":[["quantity","1"],["quantity","2"],["quantity","1"]]}` | `{"shown":[1,2,1],"writes":[["quantity","1"],["quantity","2"],["quantity","1"]]}` | pass |
| decrement at zero stays zero | `{"storageSeed":{},"ops":["-","-"]}` | `{"shown":[0,0],"writes":[]}` | `{"shown":[0,0],"writes":[]}` | pass |
| seeded storage counts down and stops at zero | `{"storageSeed":{"quantity":"2"},"ops":["-","-","-","+"]}` | `{"shown":[1,0,0,1],"writes":[["quantity","1"],["quantity","0"],["quantity","1"]]}` | `{"shown":[1,0,0,1],"writes":[["quantity","1"],["quantity","0"],["quantity","1"]]}` | pass |
| negative stored value is treated as zero | `{"storageSeed":{"quantity":"-4"},"ops":["-","+"]}` | `{"shown":[0,1],"writes":[["quantity","1"]]}` | `{"shown":[0,1],"writes":[["quantity","1"]]}` | pass |
| non-numeric stored value is treated as zero | `{"storageSeed":{"quantity":"abc"},"ops":["+"]}` | `{"shown":[1],"writes":[["quantity","1"]]}` | `{"shown":[1],"writes":[["quantity","1"]]}` | pass |
| two isolated runs of every fixture agree | `"all fixture sequences, each run in two fresh browser contexts"` | `"identical transcripts"` | `{"runs":2,"sequences":5,"identical":true}` | pass |
