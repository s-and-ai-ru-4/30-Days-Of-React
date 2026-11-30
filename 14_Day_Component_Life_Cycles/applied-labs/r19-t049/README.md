# Applied lab R19-T049: Remote-Data State Regression-Focused Lab

This is an added activity for [Day 14: Component Life Cycles](../../14_component_life_cycles.md).

It implements the same remote-data lifecycle as R19-T045 — an injected fetch adapter with loading, error, and retry states — with a **regression-focused contribution**: a focused test that passes on the correct code and provably fails on a one-line mutant of the decisive condition.

## Contract

- **Component:** `RemoteDataLoader` (`example.jsx`)
- **Decisive Condition (line under mutation):**
  ```js
  const isError = status === 'error'   // CORRECT
  // const isError = status !== 'error' // ONE-LINE MUTANT
  ```
- **Fixtures:** Cover HTTP 200 success, rejected request (failure), and retry-success. No live API call is made.
- **Regression Test:** "decisive condition — alert is shown ONLY on error status, not on success"
  - Passes on the correct implementation.
  - Fails on the one-line mutant (inverted condition renders an alert incorrectly on the success state).
- **Mutation Evidence:** `work/R19-T049/negative-run.txt` records the mutant run output.

## Running the check

From the repository root:

```bash
cd 14_Day_Component_Life_Cycles/applied-labs/r19-t049 && npm ci && cd -

# Correct implementation (all tests pass):
node 14_Day_Component_Life_Cycles/applied-labs/r19-t049/check.mjs

# Mutant run (regression test must fail):
node 14_Day_Component_Life_Cycles/applied-labs/r19-t049/check.mjs --mutant
```
