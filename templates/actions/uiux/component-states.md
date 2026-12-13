# Component States

Part of `actions/uiux.md`. Read it when a run designs an interactive component that is new, a new variant, or used in a way the design system does not specify (step 4).

**Design each component like a designer would.** Walk the screen component by component, the way a UI designer does when drawing it from scratch, and ask the questions a designer asks of every control the user touches. "The Sign in button: does it glow on hover? Does a ring show around it on keyboard focus? Does it grow a little on hover, or press down when clicked? What does it show while signing in?"

1. **Pick the components to design.** Every interactive component that is new, a new variant, or used in a way the design system does not specify: buttons, links, inputs, selects, checkboxes and toggles, cards and rows that open something, tabs, menus, chips, icons that act. An existing component whose states the design system already defines is reused as is; name it and do not ask again.
2. **Go through its states**, each with how it looks and how it changes:

   | State | Questions to answer |
   |---|---|
   | Rest | Fill, border, or text only? Shadow or flat? Icon, and on which side? Size and corner radius from which tokens? |
   | Hover | Color shift, glow, shadow lift, underline, scale (and how much, 1.02 or none)? Cursor? On a clickable card or row, does the whole thing react? |
   | Focus visible | Ring or outline: color, width, offset, does it follow the corner radius? Shown for keyboard only (`:focus-visible`)? |
   | Pressed | Darker, press down (scale 0.98), inset shadow, ripple, or nothing? |
   | Loading or busy | Spinner inside the button, label changes ("Signing in…"), width kept so nothing jumps, clicks blocked? |
   | Selected, checked, or current | How it differs from hover, so the two never look alike |
   | Disabled or unavailable | Hidden, a label, or (only where the spec requires it) disabled with the reason shown? |
   | Error or success | Border, icon, message placement, and how it clears |
   | Motion | Which transitions, which duration and easing token, what is left with reduced motion (fades only) |
   | Touch | Target size, and what replaces hover on a touch screen |

3. **Ask, with a recommendation.** For each choice the design rules, the design system, or the visual direction do not settle, write the question as a designer would say it, with your recommendation and why ("Recommend no scale on hover: the form's other controls do not move, and a growing button shifts the layout around it"). Add it to section 12, grouped by component, and carry on with the recommendation. Group components that behave alike ("all primary buttons") so one answer covers them, and let the user answer "use your recommendations" for a whole group.
4. **Record the answer as a state spec** in section 3, one table per component, with the states as rows and the tokens it uses, and show it in the prototype or mockup when there is one, so the user can hover, tab to, and press each control before approving it. Once approved, a component used on more than one screen gets an entry in `docs/design-system/decisions.md`, so every page preview draws it the same way.

Follow the project's interface rules when `docs/design-system/RULES.md` exists (every action has rest, hover, visible focus, and pressed; motion explains; reduced motion travels nowhere; focus is always visible), and the accessibility target: a focus ring may be restyled, never removed, and no state may rely on color alone. A choice that conflicts with a rule is not offered as an option.
