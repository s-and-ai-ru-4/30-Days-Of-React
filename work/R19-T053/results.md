# R19-T053 check results

Command: `node 16_Higher_Order_Component/applied-labs/r19-t053/check.mjs`  
Ran at: 2026-11-28T06:20:03.544Z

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
| expected-result table agrees with the reference implementation | `"expected.json sequences"` | `"every row matches referenceRun"` | `{"sequencesCompared":5}` | pass |
| initial page shows the empty state | `[]` | `[]` | `[{"title":"No record selected","body":"Pick a country from the list."}]` | pass |
| contract: selecting B after A updates only the detail panel | `["select Finland","select Japan"]` | `[{"title":"Finland","body":"Capital: Helsinki","listUpdates":0,"detailUpdates":1},{"title":"Japan","body":"Capital: Tokyo","listUpdates":0,"detailUpdates":1}]` | `[{"title":"Finland","body":"Capital: Helsinki","listUpdates":0,"detailUpdates":1},{"title":"Japan","body":"Capital: Tokyo","listUpdates":0,"detailUpdates":1}]` | pass |
| contract: clearing the selection shows the empty state | `["select Japan","clear"]` | `[{"title":"Japan","body":"Capital: Tokyo","listUpdates":0,"detailUpdates":1},{"title":"No record selected","body":"Pick a country from the list.","listUpdates":0,"detailUpdates":1}]` | `[{"title":"Japan","body":"Capital: Tokyo","listUpdates":0,"detailUpdates":1},{"title":"No record selected","body":"Pick a country from the list.","listUpdates":0,"detailUpdates":1}]` | pass |
| selecting the same record again changes nothing | `["select Japan","select Japan"]` | `[{"title":"Japan","body":"Capital: Tokyo","listUpdates":0,"detailUpdates":1},{"title":"Japan","body":"Capital: Tokyo","listUpdates":0,"detailUpdates":0}]` | `[{"title":"Japan","body":"Capital: Tokyo","listUpdates":0,"detailUpdates":1},{"title":"Japan","body":"Capital: Tokyo","listUpdates":0,"detailUpdates":0}]` | pass |
| select, clear, select another | `["select Kenya","clear","select Finland"]` | `[{"title":"Kenya","body":"Capital: Nairobi","listUpdates":0,"detailUpdates":1},{"title":"No record selected","body":"Pick a country from the list.","listUpdates":0,"detailUpdates":1},{"title":"Finland","body":"Capital: Helsinki","listUpdates":0,"detailUpdates":1}]` | `[{"title":"Kenya","body":"Capital: Nairobi","listUpdates":0,"detailUpdates":1},{"title":"No record selected","body":"Pick a country from the list.","listUpdates":0,"detailUpdates":1},{"title":"Finland","body":"Capital: Helsinki","listUpdates":0,"detailUpdates":1}]` | pass |
