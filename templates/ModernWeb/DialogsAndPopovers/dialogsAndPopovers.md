---
name: web-dialogs-popovers
description: "Native layers above the page: the dialog element with showModal, the Popover API, declarative invokers (commandfor, popovertarget), light dismiss with closedby, CSS anchor positioning for tooltips and menus, top-layer entry and exit animation, navigation drawers, toasts, and preventing scroll under a modal. Use when building a modal, confirmation, drawer, sheet, menu, dropdown, tooltip, hovercard, or toast, or reviewing code that hand-builds one with divs, z-index, and focus traps."
---

# Dialogs, Popovers, and Anchored Layers

The browser has a **top layer**: `<dialog>` opened with `showModal()` and
elements with the `popover` attribute render above everything, with no
`z-index` war and no portal. Use them instead of absolutely positioned
`div`s.

## Choose the element

| Need | Use |
|---|---|
| Blocks the page until answered (confirm, form, alert) | `<dialog>` + `showModal()` |
| Non-blocking layer that closes when the user clicks away or presses Esc (menu, dropdown, picker, hovercard) | `popover` (auto) |
| Layer that stays until closed explicitly (toast, sidebar that is also a drawer) | `popover="manual"` |
| Drawer that is only a drawer | `<dialog>` + `showModal()`, full height, slide in |
| Hint that never takes focus (tooltip) | `popover="hint"` where supported, else `popover="manual"` toggled on hover and focus |

## Status at writing (verify)

| Feature | Status |
|---|---|
| `<dialog>`, `showModal()`, `::backdrop` | Widely available |
| `popover`, `popovertarget` | Baseline 2024 |
| `inert` | Widely available |
| `@starting-style`, `transition-behavior: allow-discrete` | Baseline 2024 |
| `command` / `commandfor` invokers | Newer; check before relying on it |
| `closedby` on dialog | Limited |
| CSS anchor positioning (`anchor-name`, `position-anchor`, `position-area`, `position-try`) | Limited / newly shipping; check |
| `popover="hint"`, `interestfor` | Limited |

## MANDATORY

- Open modals with `showModal()`, never `show()` or `open` attribute, so the
  page behind is inert, focus moves in, and Esc closes it.
- Give every dialog an accessible name: `aria-labelledby` pointing at its
  heading, or `aria-label`.
- Keep a visible close button inside every dialog and popover; light
  dismiss and Esc are not discoverable to everyone.
- Triggers are `<button>`s. Focus returns to the trigger on close (native
  for dialog and popover; keep it in any fallback).
- Put the initial focus deliberately: `autofocus` on the first useful
  control, or on the least destructive button in a confirmation.

## Patterns

Declarative open and close, no JavaScript:

```html
<button commandfor="confirm" command="show-modal">Delete…</button>
<dialog id="confirm" aria-labelledby="confirm-title" closedby="any">
  <h2 id="confirm-title">Delete this invoice?</h2>
  <form method="dialog">
    <button value="cancel" autofocus>Cancel</button>
    <button value="delete">Delete</button>
  </form>
</dialog>
```

`<form method="dialog">` closes the dialog and sets `dialog.returnValue` to
the clicked button's `value`; read it in the `close` event.

Popover menu with anchor positioning:

```html
<button popovertarget="menu" style="anchor-name: --menu-btn">Actions</button>
<div id="menu" popover style="position-anchor: --menu-btn;
     position-area: block-end span-inline-end;
     position-try-fallbacks: flip-block, flip-inline;">…</div>
```

Entry and exit animation from the top layer:

```css
dialog, [popover] {
  transition: opacity .2s, translate .2s, overlay .2s allow-discrete, display .2s allow-discrete;
  opacity: 0; translate: 0 1rem;
}
dialog[open], [popover]:popover-open { opacity: 1; translate: 0 0; }
@starting-style {
  dialog[open], [popover]:popover-open { opacity: 0; translate: 0 1rem; }
}
dialog::backdrop { background: rgb(0 0 0 / .4); }
@media (prefers-reduced-motion: reduce) { dialog, [popover] { transition: none; } }
```

Prevent scroll behind a modal without JavaScript:
`html:has(dialog[open]:modal) { overflow: hidden; }`.

Esc handling: listen for `cancel` on the dialog to intercept (unsaved
changes), not `keydown` on `document`.

## Fallbacks

- `closedby` missing (critical: users expect click-outside to close):

```js
if (!("closedBy" in HTMLDialogElement.prototype)) {
  dialog.addEventListener("click", (event) => {
    const r = dialog.getBoundingClientRect();
    const inside = event.clientX >= r.left && event.clientX <= r.right &&
                   event.clientY >= r.top && event.clientY <= r.bottom;
    if (!inside) dialog.close("dismiss");
  });
}
```

- Invokers missing: one delegated listener that reads `commandfor` and
  `command` and calls `showModal()`, `close()`, or `togglePopover()`.
- Anchor positioning missing: `@supports not (anchor-name: --a)` places the
  layer with a small measured fallback (`getBoundingClientRect` on open
  and on resize), or keeps it in normal flow below the trigger. Do not add a
  positioning library for this alone.
- `@starting-style` missing: the layer appears without animation; acceptable
  as an enhancement.

## Red flags

- A modal built from a `div` with `position: fixed`, a hand-rolled focus
  trap, and `z-index: 9999`.
- `dialog.show()` or toggling `open` for something meant to be modal.
- Click-outside implemented with `event.target === dialog` (fails on padding
  and on the backdrop of a full-screen dialog; use `closedby` or the
  bounding-rect check).
- A click listener that only calls `showPopover()` (use `popovertarget`).
- Dialog or popover with no accessible name or no visible close button.
- Body scroll locked by setting `document.body.style.overflow` in JS and
  never restored on every close path.
- Tooltips that appear only on hover (keyboard and touch users never see
  them) or that contain interactive content.
- A positioning library (Popper, Floating UI) added for one simple dropdown
  where anchor positioning plus a small fallback would do.

## Testing notes

- Assert with roles: `getByRole("dialog", { name: "Delete this invoice?" })`.
- Test every close path: close button, Esc, click outside, form submit;
  after each, assert focus is back on the trigger.
- Assert the page behind is inert while modal (a background button cannot
  be focused with Tab).
- Run the light-dismiss fallback in a browser without `closedby`, or stub
  the detection in a component test.

## Related

- `../AccessibleComponents/accessibleComponents.md` — focus and inert content.
- `../MotionAndTransitions/motionAndTransitions.md` — entry and exit animation.
- `../BaselinePolicy/baselinePolicy.md` — when a fallback is needed.
- `../../UIUX/README.md` — when a modal is the right interaction at all.
