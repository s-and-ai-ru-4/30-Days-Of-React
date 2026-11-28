# R19-T054 check results

Command: `node 22_Form_Using_Hooks/applied-labs/r19-t054/check.mjs`  
Ran at: 2026-11-28T06:21:23.751Z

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
| contract: changing channel removes the old subscription | `["emit news n1","channel sports","emit news n2","emit sports s1"]` | `"news listeners 0, sports 1; only s1 shown after the switch"` | `[{"op":"load","listeners":{"news":1},"messages":[]},{"op":"emit news n1","listeners":{"news":1},"messages":["n1"]},{"op":"channel sports","listeners":{"sports":1},"messages":[]},{"op":"emit news n2","listeners":{"sports":1},"messages":[]},{"op":"emit sports s1","listeners":{"sports":1},"messages":["s1"]}]` | pass |
| contract: unmount leaves zero active listeners | `["emit news n1","hide","emit news n2"]` | `"listeners {} after hide; no errors from the late emit"` | `[{"op":"load","listeners":{"news":1},"messages":[]},{"op":"emit news n1","listeners":{"news":1},"messages":["n1"]},{"op":"hide","listeners":{},"messages":null},{"op":"emit news n2","listeners":{},"messages":null}]` | pass |
| invariant holds across a longer sequence | `["emit news n1","emit sports s1","channel sports","emit sports s2","emit news n2","channel news","channel sports","emit sports s3","hide","emit sports s4","show","emit sports s5","channel news","hide"]` | `"page and listener counts match the model after every operation"` | `[{"op":"load","listeners":{"news":1},"messages":[]},{"op":"emit news n1","listeners":{"news":1},"messages":["n1"]},{"op":"emit sports s1","listeners":{"news":1},"messages":["n1"]},{"op":"channel sports","listeners":{"sports":1},"messages":[]},{"op":"emit sports s2","listeners":{"sports":1},"messages":["s2"]},{"op":"emit news n2","listeners":{"sports":1},"messages":["s2"]},{"op":"channel news","listeners":{"news":1},"messages":[]},{"op":"channel sports","listeners":{"sports":1},"messages":[]},{"op":"emit sports s3","listeners":{"sports":1},"messages":["s3"]},{"op":"hide","listeners":{},"messages":null},{"op":"emit sports s4","listeners":{},"messages":null},{"op":"show","listeners":{"sports":1},"messages":[]},{"op":"emit sports s5","listeners":{"sports":1},"messages":["s5"]},{"op":"channel news","listeners":{"news":1},"messages":[]},{"op":"hide","listeners":{},"messages":null}]` | pass |
| selecting the current channel again does not resubscribe | `["emit news n1","channel news","emit news n2"]` | `"messages n1, n2 kept; one news listener"` | `[{"op":"load","listeners":{"news":1},"messages":[]},{"op":"emit news n1","listeners":{"news":1},"messages":["n1"]},{"op":"channel news","listeners":{"news":1},"messages":["n1"]},{"op":"emit news n2","listeners":{"news":1},"messages":["n1","n2"]}]` | pass |
| the Send form emits on the selected channel | `"type \"hello\" and press Send on #news; type \"   \" and press Send"` | `"one message \"hello\"; the blank draft is not sent"` | `{"messages":["hello"]}` | pass |
