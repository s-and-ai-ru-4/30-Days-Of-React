# R19-T037: Controlled Form Validation (Executable Lesson Example)

This added activity complements [Day 11: Events](../../11_events.md) with an executable controlled form validation example and a worked walkthrough from raw input through intermediate state to normalized output.

## Worked Explanation: Input → Intermediate State → Output

1. **Raw Input (`onChange`)**: Typing into the labelled `Name` and `Email` fields stores `values.name` and `values.email` directly in React state. For example:
   - Input: `name = "  Grace Hopper  "`, `email = "  GRACE@EXAMPLE.COM  "`
2. **Intermediate State (`validateFormValues` in [validation.js](validation.js))**:
   - `trimmedName = name.trim()` → `"Grace Hopper"`
   - `normalizedEmail = email.trim().toLowerCase()` → `"grace@example.com"`
   - If `trimmedName` is empty, `errors.name = "Name is required."`
   - If `normalizedEmail` fails `/^[^\s@]+@[^\s@]+\.[^\s@]+$/`, `errors.email = "Enter a valid email address."`
3. **Output (`onSubmit`)**:
   - Calling `event.preventDefault()` prevents page reload.
   - Any non-empty error blocks submission (`submissionCount` stays `0`, `payload` stays `null`).
   - When both fields are valid, `submissionCount` increments by `1` and one normalized payload `{ "name": "Grace Hopper", "email": "grace@example.com" }` is emitted.

## Run the example

```sh
npm ci
npx playwright install chromium
npm run dev
```

## Run the executable check

```sh
node check.mjs
```
