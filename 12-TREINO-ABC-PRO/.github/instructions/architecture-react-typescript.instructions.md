---
applyTo: "src/**"
---

# React TypeScript Web Architecture

These rules apply to the single React Web/PWA application rooted at the repository root. The product target is specified by `.github/instructions/arquitetura-core.md` and the technical briefing. Distinguish that target from the code currently implemented; do not assume any described feature is complete.

- Use React, TypeScript, React Router, and the established Web component and styling system.
- Keep routing, forms, browser storage, modal behavior, and DOM-specific components in the Web app.
- Keep Zod contracts, Zustand state, Firestore repositories, and business-orchestration services in their designated application layers as they are implemented; do not access Firestore directly from views.
- A page Context contains only state values and their setters. Keep business operations and event handlers in the page/component hooks, following `.github/instructions/page-view-pattern.instructions.md`.
- Do not persist workout execution progress or queue Firestore writes in browser storage. Active-workout progress is stored remotely, and changes must be confirmed by an online Firestore transaction.
- Preserve accessibility, responsive layouts, explicit loading/empty/error states, and existing behavior during migration.
- Use React Hook Form with Zod resolvers for the specified forms. Keep private Firestore records scoped to the authenticated user and protected by Security Rules.
- Preserve source-template isolation and recover active-workout progress from Firestore. The authenticated app must be blocked while offline with a Sonner notification; login and profile setup remain accessible.
