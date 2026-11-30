# Applied lab R19-T047: Context Scope & Independent Subtrees

This is an added activity for [Day 26: Context](../../26_context.md).

It implements a hierarchical React Context architecture demonstrating scope propagation, isolated nested providers, and dynamic failure/recovery without application restart.

## Contract

- **Component:** `App` (`example.jsx`)
- **ThemeContext & Root Provider:**
  - Manages root theme state (`light` / `dark` / `solarized`).
  - Toggling root theme propagates instantly to all direct consumers (`Root Consumer 1`, `Root Consumer 2`).
- **Independent Subtree:**
  - A nested `<ThemeProvider initialTheme="dark">` creates a localized context boundary.
  - Toggling or modifying the root theme does not alter the nested subtree's state.
  - Toggling the nested subtree alters only consumers inside that nested provider.
- **Contribution Focus (Failure & Recovery):**
  - Submitting an empty or invalid theme displays an accessible error `<div role="alert">` while preserving existing context state.
  - Submitting a valid theme name (`solarized`) clears the error alert and updates consumers immediately without unmounting or restarting the component tree.

## Running the check

From the repository root:

```bash
cd 26_Context/applied-labs/r19-t047 && npm ci && cd -
node 26_Context/applied-labs/r19-t047/check.mjs
```

To run an interactive local server:

```bash
node 26_Context/applied-labs/r19-t047/check.mjs --serve
```
