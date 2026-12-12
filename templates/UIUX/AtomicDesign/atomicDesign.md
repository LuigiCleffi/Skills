---
name: uiux-atomic-design
description: "How to structure a front end and its design system with atomic design: the five levels (atoms, molecules, organisms, templates, pages) mapped to code, which level may use which, where data and layout live, one responsibility per molecule, context-agnostic names, a versioned design system components package that production imports (not copies), a component workbench showing every variation, state, size, and where each pattern is used, the interface inventory that starts it in an existing app, governance (modify, add on the second use, deprecate with a replacement), and the alternatives to offer when the team does not want it, based on Brad Frost's Atomic Design (chapters 1 to 5). Use when setting up or reviewing a front end's component structure, creating a design system or UI components package, deciding where a new component goes, naming components, splitting a component that does too much, adding Storybook or another workbench, auditing inconsistent UI (five kinds of button), versioning or deprecating shared components, or when the user mentions atomic design, atoms, molecules, organisms, templates, pages, design system, component library, pattern library, UI kit, or packages/ui."
---

# Atomic Design

Build interfaces as systems, not pages. A page is the last, most specific step of a hierarchy of reusable parts, and the parts and the whole are designed together: you zoom into a part, step back to see the page it serves, and fix the part when the page shows it does not hold. This kit uses atomic design as the default structure for every client (web or native) and keeps the reusable parts in the project's own design system package. When the team chooses otherwise, see *Alternatives*.

The levels are a mental model, not a sequence. Never design or build all atoms first and hope they add up to a page; work on a real screen and extract the parts as they prove themselves.

## Essentials

Read this section first; it is often enough. The sections after it give the reasons, the steps, and the cases behind these rules: read only the ones the task needs.

### Rules

- **Work on real screens and extract parts as they prove themselves**, then fill pages with hard cases (empty, long, many) and fix the part that breaks.
- **Let dependencies point down only**, from pages to templates, organisms, molecules, atoms and tokens, and enforce it with an import boundary lint rule.
- **Fetch data and hold state only in pages**; everything below receives data through props, slots or children so it renders alone.
- **Give each molecule one job and express variations and states as props** of one component, never as copies.
- **Name patterns for what they are, not where they first appeared**, using the ubiquitous language for domain concepts.
- **Keep reusable parts in one versioned design system package** that apps import through its public entry point, with semver and a changelog per release.
- **Show every pattern, variation, state and extreme data in a workbench**, with accessibility checks and visual regression running on its stories in CI.
- **Promote a pattern on its second use, deprecate with a named replacement before removing**, give the package an owner, and record the chosen structure as an ADR.

### Red flags

- Components named after a page or a campaign (`HomepageHero`, `BlackFridayButton`).
- An atom importing a molecule, a molecule fetching data, a template holding real content.
- Several components for the same job (a second button that differs only in color).
- A component copied from the package into an app and edited there.
- The package without versions, changelog, or owner; a workbench that no longer matches production.
- A component that cannot be rendered alone because it reaches for global state or the router.
- Building all atoms up front before any real screen exists, or a "pattern" created for a single use.
- Pages that were never tried with empty, long, and many items.
- Adopting a framework wholesale and then overriding most of it.

### Decisions to hand off

| Decide | Dev implements | Tdd / acceptance verifies |
|---|---|---|
| The component structure (atomic design or an alternative) and the level names | Folders per level; an import boundary lint rule | Lint fails on an upward import |
| The design system package: name, public API, versioning | `packages/ui` (or the agreed path) exported through its entry point; changelog per release | Build fails on imports from internal paths |
| Where each new component sits (level, package or app) | Placed at that level, using only lower levels | Review against the UI/UX inventory |
| Variations and states per component | Props, not copies; one story per state | A story and a component test per state; accessibility check per story |
| Hard cases each page must survive | Seed or story data with empty, long, many, and permission variants | A test or story per case |
| Governance: owner, how patterns are added and deprecated | Deprecation warnings with the replacement | Lint warns on deprecated imports |

## The five levels, in code

| Level | What it is | Example | May use | Never |
|---|---|---|---|---|
| Tokens (kit addition) | Named values: color, space, type, radius, shadow, motion | `color.action.primary`, `space.4` | nothing | hold a component |
| Atoms | The smallest element that still does a job; cannot be split without losing it | `Button`, `Input`, `Label`, `Icon`, `Avatar`, `Heading` | tokens | import another component, fetch data, know a page |
| Molecules | A small group of atoms that works as one unit with **one** job | `SearchField` (label, input, button), `FormField` (label, input, hint, error), `MenuItem` | atoms, tokens | do two jobs, fetch data |
| Organisms | A distinct section of an interface, built from molecules, atoms, or other organisms; may repeat one molecule | `SiteHeader` (logo, nav, search), `ProductGrid`, `DataTable`, `CommentThread` | organisms, molecules, atoms | fetch data or read global state directly; receive it as props |
| Templates | A page layout that places organisms and shows the content **structure**: slots, lengths, image ratios, without real content | `DashboardTemplate`, `ListDetailTemplate` | organisms and below | hold real content, fetch data |
| Pages | A template filled with real, representative data: the route the user visits | `/orders` page | templates; data fetching, routing, and state live here | contain styling or markup that belongs to a lower level |

- **Dependencies point down only.** A level uses the levels below it, never above. An atom that imports a molecule, or a molecule that knows which page it is on, is a defect. Enforce it with the project's lint (an import boundary rule per folder) rather than review alone.
- **Data enters at the page.** Pages fetch and own state; templates and everything below receive data through props, slots, or children. This keeps every component testable and viewable in isolation.
- **One job per molecule.** A molecule that searches and also filters and also shows results is two or three molecules. Small units are easier to test, reuse, and keep consistent.
- **Pages test the system.** Fill templates with the hard cases: zero, one, and many items; the 40-character and the 340-character title; a first-time user with nothing yet; an admin who sees extra actions; a long name in every language the product ships. When a page breaks, fix the part that broke (often an atom or a molecule), not the page.
- **Variations are inputs, not copies.** Sizes, tones, states (hover, focus, pressed, loading, disabled, error, selected) are props of one component. A second component that differs only in color is a defect.
- **Names are context-agnostic.** Name a pattern for what it is, not where it first appeared: `Card`, `Carousel`, `StatusBadge`; never `HomepageCard` or `CheckoutBlueButton`. Name it in the ubiquitous language where the concept is domain-specific (`OrderStatusBadge` names a domain concept, not a page).
- **The level names may change.** A team may call the levels something else (base, components, sections, layouts, screens); record the names in the ADR and use them as folder names. Keep the hierarchy and the dependency direction.

## The design system package

Every client gets its own design system package, so the reusable parts exist once and every app imports the same version.

```text
packages/
  ui/                      # the design system package, e.g. @acme/ui
    src/
      tokens/              # design tokens (also emitted as CSS variables)
      atoms/Button/        # Button.tsx, Button.test.tsx, Button.stories.tsx, README.md
      molecules/FormField/
      organisms/DataTable/
      index.ts             # the public API: export only what apps may use
    CHANGELOG.md
    package.json           # versioned with semver
apps/
  web/
    src/
      organisms/           # product-specific organisms that are not reusable yet
      templates/
      pages/               # routes: data, state, and a template
```

- **What goes in the package:** tokens, atoms, molecules, and the organisms that are context-agnostic and reused (or certain to be). **What stays in the app:** templates, pages, and organisms specific to one product. An app organism moves into the package when a second product needs it.
- **One source of truth.** Production imports the package; it never copies a component out of it. A change to a pattern reaches documentation and production through one release.
- **A public API.** Apps import from the package's entry point (`@acme/ui`), never from its internal paths, so its structure can change without breaking them.
- **Versioned and recorded.** Semver: a removed or renamed prop is a major version. Every release has a changelog entry that says what changed and how to upgrade. A single-repository project can keep the package as a workspace folder and still follow these rules.
- **Built with the project's stack.** Use the client technology the ADRs chose (React, Vue, Angular, Svelte, Web Components, SwiftUI, Jetpack Compose); the levels and the rules are the same.

```tsx
// molecules/FormField/FormField.tsx: a molecule uses only atoms and tokens.
import { Label } from "../../atoms/Label/Label";
import { Input, type InputProps } from "../../atoms/Input/Input";
import { Text } from "../../atoms/Text/Text";

export interface FormFieldProps extends InputProps {
  label: string;
  hint?: string;
  error?: string;
}

export function FormField({ id, label, hint, error, ...input }: FormFieldProps) {
  const describedBy = error ? `${id}-error` : hint ? `${id}-hint` : undefined;
  return (
    <div className="form-field">
      <Label htmlFor={id}>{label}</Label>
      <Input id={id} aria-invalid={Boolean(error)} aria-describedby={describedBy} {...input} />
      {hint && !error && <Text id={`${id}-hint`} tone="muted">{hint}</Text>}
      {error && <Text id={`${id}-error`} tone="danger" role="alert">{error}</Text>}
    </div>
  );
}
```

## The workbench (pattern library)

The package has a workbench where every pattern can be seen and tested alone (Storybook, Histoire, Ladle, Pattern Lab, or the platform's previews such as SwiftUI previews). Whatever the tool, it must show:

- every pattern by level, rendered with its real code, and the code itself;
- every variation and state (each size and tone; hover, focus, pressed, loading, disabled, error, selected);
- the whole range of widths, not only three device sizes; components respond to their container where the platform supports container queries;
- realistic and extreme data (long text, empty, many items), set as data, so non-developers can read and change it;
- a short description and notes per pattern (when to use it, accessibility, performance);
- what each pattern is built from and where it is used, so a change shows what to retest and unused patterns can be removed.

Accessibility checks and visual regression run on the workbench's stories in CI.

## Starting in an existing app: the interface inventory

Before restructuring an app that grew page by page, take one screenshot of each distinct pattern (not every instance) across the whole app, grouped by category: global elements, navigation, buttons, forms, headings, lists, cards and blocks, tables, icons, images and media, messages and alerts, modals and panels, colors, motion, third-party widgets. Show it to the team and the user: it makes the cost of inconsistency visible (twelve kinds of button) and sets the scope. Then decide, per category, what stays, what merges, and what each one is called, and migrate one category at a time behind the package's API.

## Keeping the system alive

- **Design system first.** Before changing a component for one screen, ask what the change does to every place that uses it. A one-off tweak is either a documented variant or the wrong component.
- **Three kinds of change.** Modify (bug fix, accessibility, performance, a new prop); add (a new pattern); remove (deprecate). Add with care: a need seen once stays in the app; it becomes a pattern when a second place needs it.
- **Deprecate, do not delete.** Mark the pattern deprecated in code (a warning in development, a lint rule) with the replacement named, ask the teams that use it, and remove it in the next major version.
- **Owners and users.** Someone owns the package: reviews additions, keeps the docs current, and publishes releases. Everyone else uses it and proposes changes through issues or pull requests. The governance answers who approves a change, how a new pattern is requested, how bugs are handled, and how users hear about releases.
- **Never finished.** A design system is maintained like a product, with a backlog. Refresh its look through tokens and components; do not throw it away when it looks dated.

## Alternatives (when the team does not want atomic design)

Atomic design is the recommendation; the engineer and the product decide (`actions/architecture.md`, Step 4, *Client component structure*). Offer these, each tied to what the product plan settled:

| Alternative | Fits when the product decided | Trade-off |
|---|---|---|
| Adopt an existing component library (Material UI, Chakra, Mantine, Angular Material, shadcn/ui copied in and owned) with thin project wrappers | an MVP or internal tool, speed over a distinct brand, one small team | looks like everyone else; fighting it costs more than building once the brand diverges; bloat |
| Feature-sliced design (app, pages, widgets, features, entities, shared) | a large app organized around business features, several teams by feature | strong feature boundaries, weaker cross-feature visual consistency unless `shared/ui` is itself a small design system |
| Container and presentational components | a small app with few screens and no plan for several products | simple; does not say where reusable parts live or how they grow |
| Platform defaults (SwiftUI or Compose views following the platform's human interface guidelines) | a native-only product that should feel like the platform | consistent with the platform, not across platforms |

Whatever is chosen, record it as an ADR, with the levels or folders and the import rule, so every later session follows the same structure.

