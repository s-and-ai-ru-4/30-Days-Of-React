# R19-T037 Check Evidence

## Environment

- Node.js: `v26.14.0`
- npm: `11.21.3`
- React / React DOM: `18.3.1`
- Vite: `7.3.8`
- Playwright: `1.65.1` (Chromium Headless Shell `159.0.8154.6`, v1255)
- Check command: `node 11_Day_Events/applied-labs/r19-t037/check.mjs`

## Expected vs Actual Results

| Case | Inputs / Sequence | Expected | Actual |
| --- | --- | --- | --- |
| Pure validation unit checks | `validateFormValues({ name: '   ', email: '' })` and `validateFormValues({ name: '  Grace Hopper  ', email: '  GRACE@EXAMPLE.COM  ' })` | Blank/invalid returns `isValid: false` + `payload: null`; valid returns `isValid: true` + normalized payload | Passed (2 unit checks) |
| Blank form submit | Click `Submit` with empty `Name` and `Email` | Both inline alerts (`Name is required.`, `Enter a valid email address.`), `Submission count: 0`, `null` payload | Passed |
| Invalid email submit | Fill `Name` with `  Grace Hopper  `, `Email` with `grace-invalid`, click `Submit` | Name alert clears, email alert remains, `Submission count: 0` | Passed |
| Valid retry in same session | Fill `Email` with `  GRACE@EXAMPLE.COM  `, verify intermediate trace, click `Submit` | Email alert clears, intermediate trace shows `trimmedName="Grace Hopper"` & `normalizedEmail="grace@example.com"`, `Submission count: 1`, payload `{"name":"Grace Hopper","email":"grace@example.com"}` | Passed |
| Runtime errors | Browser `console` error & `pageerror` listeners | Zero errors, exit code `0` | `R19-T037 PASS: 5 controlled form validation checks passed.` (exit code `0`) |
