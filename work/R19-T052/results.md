# R19-T052 check results

Command: `node 13_Day_Controlled_Versus_Uncontrolled_Input/applied-labs/r19-t052/check.mjs`  
Ran at: 2026-11-28T06:18:36.393Z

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
| slow response for A cannot overwrite newer response for B | `"look up ada, look up bob, resolve bob, then resolve ada"` | `"shows Bob Kahn; ada ignored as superseded"` | `{"shown":"Bob Kahn (United States)","events":[{"type":"request","id":"ada","request":1},{"type":"request","id":"bob","request":2},{"type":"applied","id":"bob","request":2},{"type":"ignored","id":"ada","request":1,"reason":"superseded"}]}` | pass |
| A resolving first while B is pending is still dropped | `"look up ada, look up bob, resolve ada, then resolve bob"` | `"still loading bob after ada resolves; then Bob Kahn"` | `{"shown":"Bob Kahn (United States)","applied":[{"type":"applied","id":"bob","request":2}]}` | pass |
| injected real delays: ada 300 ms, bob 20 ms | `{"delays":{"ada":300,"bob":20},"lookups":["ada","bob"]}` | `"Bob Kahn after both timers fire"` | `{"shown":"Bob Kahn (United States)","events":[{"type":"request","id":"ada","request":1},{"type":"request","id":"bob","request":2},{"type":"applied","id":"bob","request":2},{"type":"ignored","id":"ada","request":1,"reason":"superseded"}]}` | pass |
| no state update after unmount | `"look up ada, untick \"Show lookup\", resolve ada"` | `"ada ignored as unmounted; nothing applied; no console errors"` | `{"events":[{"type":"request","id":"ada","request":1},{"type":"ignored","id":"ada","request":1,"reason":"unmounted"}]}` | pass |
| rejects "" without a request | `""` | `"Enter a user id."` | `{"shown":"Enter a user id.","requests":[]}` | pass |
| rejects "   " without a request | `"   "` | `"Enter a user id."` | `{"shown":"Enter a user id.","requests":[]}` | pass |
| rejects "ad@" without a request | `"ad@"` | `"User ids use letters only."` | `{"shown":"User ids use letters only.","requests":[]}` | pass |
| rejects "ada 2" without a request | `"ada 2"` | `"User ids use letters only."` | `{"shown":"User ids use letters only.","requests":[]}` | pass |
| an empty submit retires the request in flight | `"look up ada, submit an empty box, resolve ada"` | `"stays on \"Enter a user id.\"; ada ignored as superseded"` | `{"shown":"Enter a user id.","events":[{"type":"request","id":"ada","request":1},{"type":"rejected","input":"","request":2},{"type":"ignored","id":"ada","request":1,"reason":"superseded"}]}` | pass |
| unknown id shows an empty result | `"  ZED  "` | `"No user found for \"zed\"."` | `{"shown":"No user found for \"zed\"."}` | pass |
