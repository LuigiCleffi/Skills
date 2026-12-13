# Mobile Apps: Design and Build

Read this when designing new mobile app screens, or building phone screens from a mockup in React Native, Expo, SwiftUI, or UIKit. It extends `designFirst.md` for phones: the brief and the mockup rules there still apply.

## 1. Design the screens as one app

- **Brief.** Name the app, its users, the screens in scope, each screen's job and primary action, the real content, and the style direction. Confirm the platforms (iOS, Android, both), the minimum OS versions, and the framework from the project; a new app with no preference starts with the user's choice, recommended with its trade-off.
- **Phone mockups.** One page preview per screen under `docs/design-system/preview/` (`actions/uiux/design-system.md`), drawn at 390 × 844 points. Draw each screen as it appears on the device, with the app's own header and bar, but never a fake status bar, home indicator, or device frame.
- **Native patterns first.** Tabs for peer destinations (five at most), a stack for drill-down, a sheet for a bounded task, a full-screen modal for a focused flow that must be finished or abandoned. Use the platform's controls (switches, pickers, segmented controls, swipe actions) where they fit; keep the product's character in type, color, imagery, and composition, not in reinvented controls.
- **Thumb reach.** The primary action sits where a thumb reaches (bottom half, or the navigation bar's trailing slot); destructive actions are not next to it.
- **Two shots per screen.** Take a **viewport shot** at 390 × 844 to show the user, and a full-height **review shot** to judge the screen: content below the fold is invisible in the first. Before saying something is missing, check the review shot and the mockup's HTML.
- **Show and approve.** Show the viewport shots of every new or changed screen, one line each, plus one overview of all screens together. Record the approved versions as the visual target. Inside a `uiux` run, the shots and the approval go in the run's final message with the other open questions.

## 2. Derive the navigation before any screen

Each mockup draws the whole screen, chrome included. Read the set as one app and derive the navigator from it, so the navigator draws the chrome once and each screen renders only its own content:

- The same bottom bar on several screens: tab siblings under one layout.
- A back arrow in the header: a stack child of the screen it is reached from.
- An overlay, sheet, or dialog: a modal route when it belongs in history (it can be linked or reopened by Back), a local component when it belongs to the current interaction.
- A menu button opening destinations: a drawer.
- Tabs inside the content or a floating action button: components, not routes.

Keep the app's existing navigation library. For a new React Native app with no navigator, use the framework's recommended router (Expo Router for Expo), and check the installed version's exports before writing imports. Style the tab bar and header through the navigator's options while the design fits them; a custom shape (a floating or pill bar, a raised center button, a header with search) is a component passed to the navigator.

## 3. Port the tokens once

Collect the colors, type families and sizes, spacing, radii, and shadows from the mockups into one token module the whole app imports. Resolve computed values (a radius derived with `calc()`) to numbers, convert color formats the platform does not support once, and use only the font weights the screens actually use. Bundle fonts with the app; do not load them from a web host at runtime.

## 4. Build: what silently breaks

These compile, run, and are wrong. Check each one before the first screen.

**React Native and Expo**

- **Flex direction.** A web `display: flex` is a row; in React Native the default is a column. Give every flex container an explicit direction.
- **Text.** Every string, including one inside a conditional or a stray space, sits inside `Text`. Text styles go on the `Text`, since they do not cross a `View`.
- **Styling system.** Use the one the feature already uses (StyleSheet, NativeWind, Uniwind, or another); for a new app with no preference, StyleSheet needs no build configuration and cannot be misconfigured into doing nothing.
- **Shadows.** On the New Architecture `boxShadow` carries the mockup's shadow to both platforms. On older setups, set the iOS shadow properties and Android `elevation` together, with a background color on the view.
- **Gradients.** A native gradient component, not a CSS gradient string.
- **Hover.** Never fires on touch. Move its intent to the pressed state.
- **Icons.** Use the icon set the mockup names. When the app has a package for that set, use it; otherwise embed only the SVGs used, rendered with the project's SVG support. Swapping sets changes the design.

**SwiftUI and UIKit**

- Use semantic text styles so Dynamic Type works, system colors or the app's color assets for both appearances, and SF Symbols or the app's icon set.
- Check every API against the minimum iOS version and provide a fallback.

**Both**

- **Safe areas, each edge once.** A navigator header guards the top; the screen still owns the bottom unless a tab bar covers it. A headerless screen, a custom header, a floating bottom bar, or a sticky action reads the insets itself. Android draws edge to edge by default on current SDKs, so guard it like iOS.
- **Keyboard.** Every screen with a text input keeps the focused field, its error, and the form's action reachable with the keyboard open, without adding keyboard and safe-area padding twice.
- **Scrolling.** Content-driven height and scrolling, never a fixed screen height; the last item is reachable.
- **Touch and labels.** Hit areas of at least 44 × 44 points (48 dp on Android) without enlarging the artwork; icon-only actions have accessible labels; reading order follows the screen.

## 5. Build the feature, not the mockup

The mockup's content is placeholder: rebuild each container and feed it real state, props, or API data. Make the actions work: navigation goes somewhere real, forms validate and submit, pending actions cannot be sent twice, failures show beside the action with a retry that keeps valid input, and drafts survive Back or ask before they are discarded. Build the empty, loading, error, and no-permission states `uiux` recorded. When the backend is out of scope, say so in the screen honestly rather than pretending an action succeeded.

## 6. Check it on a device

Run the flow in a simulator or on a device and capture each important state at the mockup's size, then compare with the review shots (render, compare, correct in `visualDesign.md`). Then check:

- Push, Back, tab switches, and sheet dismissal keep the intended state.
- The keyboard never covers the active field or the required action.
- The largest text size and the longest labels do not overlap, clip, or push controls off-screen.
- Dark appearance and reduced motion stay usable.
- The smallest supported phone and, when supported, a tablet.

A successful build does not prove the screen looks right. When no simulator or device is available, say so and separate code checks from interaction that was not seen.
