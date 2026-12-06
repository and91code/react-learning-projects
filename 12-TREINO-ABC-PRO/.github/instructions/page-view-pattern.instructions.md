---
applyTo: "src/views/**"
---

# Page, Context, and Hook Pattern

Follow the page structure and conventions in `.github/instructions/arquitetura-core.md` and the technical briefing. Inspect the existing page and tests before changing it; these rules describe the product target and do not imply that every target page already exists.

## Page structure

- Organize pages by flow, with the page component, its page context, and focused child components grouped together.
- Keep each page's Context minimal: it exposes only state values and their corresponding state setters. Do not put business methods, repository calls, or event handlers in the Context.
- Page and complex component logic belongs in the corresponding custom hook in the same source file as its component, as specified by the briefing.
- Hooks coordinate page data, local UI state, derived display values, and calls to application services. Components render the resulting state and connect user actions to the appropriate hook logic.
- Pass explicit, typed props to child components. Keep presentation, state coordination, business orchestration, and persistence in their designated layers.

## Data and side effects

- Repositories own Firestore reads/writes; services orchestrate domain operations such as activating a source template and completing an activity. Views, hooks, and components must not execute Firestore operations directly.
- Use React Hook Form with Zod resolvers for the specified forms.
- Load data in effects or through the established application data layer, never during render. Declare reactive dependencies and prevent stale asynchronous results from updating the page.
- Show loading, empty, validation, and error states explicitly. Do not convert failed operations into empty success states.
- Persist active-workout progress through the Firestore repository only. Do not use localStorage, IndexedDB, or an offline write queue for workout progress; confirm UI changes only after the remote operation succeeds.
- The authenticated app is online-only and is blocked on loss of connectivity with a Sonner notification; login and profile setup remain accessible.

## Preserve behavior

- Reuse existing project patterns where they do not conflict with the briefing.
- Keep changes focused, preserve unrelated behavior, and ensure the UI reflects an operation as complete only after required persistence succeeds.
