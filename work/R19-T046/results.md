# R19-T046 check results

Command: `node 03_Day_Setting_Up/applied-labs/r19-t046/check.mjs`  
Ran at: 2026-11-28T09:25:42.653Z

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
| contract: product card renders with title and useful image alt text | `"default product card"` | `{"title":"Minimalist Desk Lamp","alt":"non-empty useful description"}` | `{"title":"Minimalist Desk Lamp","altText":"Adjustable warm LED desk lamp with matte black metal finish"}` | pass |
| contract: script tag in description renders safely as text without execution | `{"description":"<script>alert(1)</script>"}` | `"literal text \"<script>alert(1)</script>\", no script DOM node, no alert dialog"` | `{"renderedText":"<script>alert(1)</script>","scriptsInjected":0,"alertFired":false}` | pass |
| contribution focus: worked explanation outlines input through intermediate AST to output | `"worked explanation inspection"` | `"step-input, step-intermediate, step-output rendered"` | `{"explanationVisible":true,"astContainsInput":true}` | pass |
| interactive: user input updates card and explanation dynamically | `"fill textarea with \"Fresh update & test\""` | `"rendered text reflects updated input safely"` | `{"updatedText":"Fresh update & test"}` | pass |
