---
name: react-typescript
description: React and TypeScript web application patterns for Treino ABC Pro.
---

# React TypeScript Web

- Inspect the target app and applicable architecture instructions before editing.
- Use React DOM, browser APIs, web routing, and the web component system only within the Web application.
- Keep UI components focused on rendering; use the existing page-hook pattern where it applies to `src/views/**`.
- Use explicit props and strict TypeScript types. Avoid unsafe casts and implicit cross-component state.
- Keep Firestore access in repositories and business orchestration in services; do not access Firestore directly from views or components.
- Use React Hook Form with Zod resolvers for forms specified by the product briefing. Persist active-workout execution progress only through the Firestore repository using online transactions; do not add local progress storage or offline write queues. Never put secrets or Firebase ID tokens in browser storage.
- Keep the authenticated app online-only and use the existing Sonner gate to notify and block app content when connectivity is lost; login and profile setup remain available.
- Preserve accessible keyboard and screen-reader behavior and responsive layouts.
- Follow `.github/instructions/arquitetura-core.md` and distinguish its product target from the implementation currently present in `src/`.
