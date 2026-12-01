---
name: web-forms
description: "Native form controls and behavior: validation after interaction with :user-invalid, constraint validation, autocomplete tokens for sign-in, sign-up, address and payment autofill, one-time codes, auto-growing fields with field-sizing, IME-safe Enter to submit, inputmode and enterkeyhint, customizable select, switches, and accessible error messages. Use when building or reviewing a form, a field, validation feedback, or a custom input control."
---

# Forms

The browser already validates, autofills, sizes, and submits forms. Most
form JavaScript re-implements that, worse. Start from a real `<form>` with
real controls and add code only for what the platform lacks.

## Status at writing (verify)

| Feature | Status |
|---|---|
| Constraint validation, `required`, `pattern`, `type=email/url/number` | Widely available |
| `autocomplete` tokens, `inputmode`, `enterkeyhint` | Widely available |
| `:user-invalid`, `:user-valid` | Baseline 2023 |
| `<search>` element | Baseline 2023 |
| `field-sizing: content` | Limited |
| `appearance: base-select` (customizable select) | Limited |
| `<input type="checkbox" switch>` | Limited (Safari) |

## MANDATORY

- Every control has a visible `<label for>` (placeholder is not a label).
- Errors are text next to the field, linked with `aria-describedby`, and set
  `aria-invalid="true"`; never color alone.
- Do not show errors before the user has interacted with the field.
- Submitting with Enter works; the submit control is a `<button type="submit">`.
- Do not block paste into password or code fields.

## Patterns

Validate after interaction, in CSS:

```css
input:user-invalid { border-color: var(--color-danger); }
input:user-invalid + .hint { display: block; }
```

`:invalid` matches on page load and shouts at users who have typed nothing;
`:user-invalid` waits for interaction or a submit attempt.

Autofill tokens (the biggest single win on sign-in and checkout):

```html
<input name="email" type="email" autocomplete="username webauthn">
<input name="password" type="password" autocomplete="current-password">
<input name="new" type="password" autocomplete="new-password">
<input name="otp" inputmode="numeric" autocomplete="one-time-code">
<input name="cc" autocomplete="cc-number" inputmode="numeric">
<input name="zip" autocomplete="shipping postal-code">
```

Auto-growing textarea:

```css
textarea { field-sizing: content; min-block-size: 3lh; max-block-size: 12lh; }
```

IME-safe Enter to submit (users composing Japanese, Chinese, or Korean press
Enter to confirm a character, not to send):

```js
input.addEventListener("keydown", (event) => {
  if (event.key !== "Enter" || event.isComposing || event.keyCode === 229) return;
  event.preventDefault();
  form.requestSubmit();
});
```

Use `form.requestSubmit()`, not `form.submit()`: it runs validation and
fires `submit`.

Custom messages and server errors through the native API:

```js
field.setCustomValidity(serverError ?? "");
field.reportValidity();
```

Customizable select, progressive: style `select, ::picker(select) {
appearance: base-select; }` inside `@supports (appearance: base-select)`;
older browsers keep the native select, which still works.

## Fallbacks

- `field-sizing` missing (enhancement): the textarea stays fixed size with
  `resize: vertical`; or a few lines that set `style.height` from
  `scrollHeight` on `input`, behind `CSS.supports("field-sizing: content")`.
- `:user-invalid` missing: apply a `.touched` class on `blur` and on submit,
  and style `.touched:invalid`.
- `switch` attribute missing: a checkbox still works; add `role="switch"`
  only if it is styled as a switch.

## Red flags

- Textarea auto-resize driven by `scrollHeight` in JS where `field-sizing`
  is available.
- `keydown` Enter submit with no `isComposing` guard.
- `:invalid` styles that fire on page load.
- Sign-in, sign-up, address, or payment fields with no `autocomplete`, or
  `autocomplete="off"` on them.
- A `div`-based select or checkbox re-implemented with ARIA when the native
  control, styled, would do.
- `form.submit()` (skips validation) or a submit handled only on button
  `click` (breaks Enter).
- `type="number"` for codes, card numbers, or ZIP codes (use `inputmode`).
- Validation duplicated in JS that ignores the constraints already in HTML.

## Testing notes

- Assert by label: `getByLabel("Email")`; assert errors with
  `toHaveAccessibleDescription`.
- Assert no error is visible before interaction, then visible after blur
  with invalid input, then gone after correction.
- Submit by pressing Enter in a field, not only by clicking.
- For IME, dispatch `keydown` with `isComposing: true` and assert no submit.
- Check the edge-case battery rows for double submit and oversized input.

## Related

- `../AccessibleComponents/accessibleComponents.md` — announcing errors.
- `../SecurityAndIdentity/securityAndIdentity.md` — passkeys and conditional mediation.
- `../../JavaScript/Browser/HttpAndForms/httpAndForms.md` — submitting with `fetch`.
