# R19-T050 check results

Command: `node 30_conclusions/applied-labs/r19-t050/check.mjs`  
Ran at: 2026-11-28T06:23:17.583Z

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
| contract: add two, complete one, filter completed leaves exactly one | `{"fixture":{"tasks":[]},"steps":["add \"Buy milk\"","add \"Call Sam\"","complete \"Buy milk\"","filter Completed"]}` | `["Buy milk"]` | `{"shown":[" Buy milk"],"status":"Showing 1 completed task."}` | pass |
| rejects blank title "" | `{"fixture":{"tasks":[]},"title":""}` | `"alert \"Task title cannot be empty.\", aria-invalid, no task added"` | `{"afterBlank":0,"afterValid":[" Real task"]}` | pass |
| rejects blank title "   " | `{"fixture":{"tasks":[]},"title":"   "}` | `"alert \"Task title cannot be empty.\", aria-invalid, no task added"` | `{"afterBlank":0,"afterValid":[" Real task"]}` | pass |
| loads the local fixture and filters it | `"fixtures.json (3 tasks, 1 completed)"` | `{"All":3,"Active":2,"Completed":1}` | `{"All":3,"Active":2,"Completed":1}` | pass |
| reopening a task moves it back to Active | `"fixture; filter Completed; untick \"Review Day 22 forms\"; filter Active"` | `"Completed list empty; Active has 3"` | `{"active":[" Review Day 22 forms"," Build the capstone board"," Write the lab README"]}` | pass |
