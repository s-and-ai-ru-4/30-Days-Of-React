# Applied lab R19-T045: Remote-Data State Deterministic Fixture Lab

This is an added activity for [Day 14: Component Life Cycles](../../14_component_life_cycles.md).

It implements a remote-data lifecycle component using local deterministic fixtures instead of live API calls. The component models realistic asynchronous lifecycles: initial loading, error states on failure, and manual retry triggers that recover into successful data states.

## Contract

- **Component:** `RemoteDataLoader` (`example.jsx`)
- **Initial Load:** Transitions from `idle` to `loading` in `componentDidMount`.
- **200 Success:** Resolves with fixture data (`fixtures.json`), renders the breed list in `<ul role="list" aria-label="Breeds">`, and increments attempt count.
- **Rejected Request:** Renders an accessible alert `<div role="alert">` displaying the network error message and a `<button>Retry</button>`.
- **Retry Recovery:** Triggering the retry button initiates a new lifecycle request, incrementing the attempt count and recovering state without a full application reload.
- **Deterministic Agreement:** Tested across isolated browser contexts to ensure two independent executions yield byte-for-byte identical outcomes.

## Running the check

From the repository root:

```bash
cd 14_Day_Component_Life_Cycles/applied-labs/r19-t045 && npm ci && cd -
node 14_Day_Component_Life_Cycles/applied-labs/r19-t045/check.mjs
```

To run an interactive local server:

```bash
node 14_Day_Component_Life_Cycles/applied-labs/r19-t045/check.mjs --serve
```
