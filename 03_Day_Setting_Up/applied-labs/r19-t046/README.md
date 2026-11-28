# Applied lab R19-T046: JSX Escaping & Product Card

This is an added activity for [Day 3: Setting Up](../../03_setting_up.md).

It implements an executable product card demonstrating JSX automatic escaping against Cross-Site Scripting (XSS) and accessible alternative image text.

## Contract

- **Component:** `ProductCard` (`example.jsx`)
- **Card Elements:**
  - Displays product title, category, and an image with descriptive alternative text (`alt="Adjustable warm LED desk lamp with matte black metal finish"`).
  - Displays a user-supplied description paragraph.
- **XSS Escaping Contract:**
  - Passing `<script>alert(1)</script>` inside description is safely rendered as literal visible text.
  - No `<script>` element is inserted into the DOM, and no script execution or alert dialog occurs.
- **Worked Explanation Pipeline:**
  1. **Input:** Raw unescaped string supplied by user or external data source.
  2. **Intermediate State:** JSX expression compiles to `React.createElement()`, producing a virtual DOM node where the description is held as a child string literal.
  3. **Output:** The React DOM reconciler assigns the value using a DOM `TextNode` (equivalent to `nodeValue` / `textContent`), never through raw HTML parsing like `innerHTML`.

## Running the check

From the repository root:

```bash
cd 03_Day_Setting_Up/applied-labs/r19-t046 && npm ci && cd -
node 03_Day_Setting_Up/applied-labs/r19-t046/check.mjs
```

To run an interactive local server:

```bash
node 03_Day_Setting_Up/applied-labs/r19-t046/check.mjs --serve
```
