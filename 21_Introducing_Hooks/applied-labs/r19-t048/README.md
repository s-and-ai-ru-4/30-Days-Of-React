# Applied lab R19-T048: State-Hook Transitions & Input-Scale Experiment

This is an added activity for [Day 21: Introducing Hooks](../../21_introducing_hooks.md).

It implements a React counter using `useState` functional updates (`setCount(prev => prev + 1)`), a prop-restoring reset action, and an input-scale experiment measuring operation and render counts across bounded interaction sizes.

## Contract

- **Component:** `CounterLab` (`example.jsx`)
- **Functional Updates:**
  - `Queue +2` dispatches two queued functional updates (`setCount(prev => prev + 1)`) in the same handler, producing `+2` in a single batched render without stale-closure loss.
- **Reset Action:**
  - `Reset` restores `count` to the `initialCount` prop value.
- **Contribution Focus (Input-Scale Experiment):**
  - Verifies exact correctness across three bounded interaction counts (`5`, `25`, `100`) and records exact operation and render counts rather than relying on fragile timing thresholds.

## Running the check

From the repository root:

```bash
cd 21_Introducing_Hooks/applied-labs/r19-t048 && npm ci && cd -
node 21_Introducing_Hooks/applied-labs/r19-t048/check.mjs
```

To run an interactive local server:

```bash
node 21_Introducing_Hooks/applied-labs/r19-t048/check.mjs --serve
```
