# Web/PWA Development Tracking

This file tracks implementation progress against the current product source of truth: [the technical briefing](../Briefing%20T%C3%A9cnico%2C%20Modelagem%20de%20Dados%20e%20Arquitetura.md). It is progress metadata, not a second source of product requirements.

## Scope and confirmed decisions

- Scope is a single React Web/PWA application rooted at the repository root. Mobile and shared multiplatform packages are not part of this project.
- The current technical briefing supersedes prior plans and project briefs.
- The Firebase Web application is the active implementation baseline. The former SQLite application and mobile/workspace artifacts have been removed from the working tree.
- Legacy SQLite user data will not be migrated.
- Derive the activity date from the browser-local date at activity time.
- Define the streak as consecutive days with at least one activity.
- Calculate monthly activity and attendance, plus weekly active-day average, month-to-date; count the current partial calendar week as a week.
- Start calendar and weekly-goal weeks on Sunday.
- Use `catalogo_listas_por_regi_o_e_fichas_de_treino_prontas.md` as the approved source for preset sheets and muscle lists.
- The authenticated Web app requires internet connectivity. It blocks authenticated content and displays a Sonner notification when offline; login and profile setup remain accessible.
- Firestore reads must be server-only and mutations must be confirmed online; workout progress is stored remotely without local persistence or an offline write queue.
- Activity retry behavior is confirmed: block simultaneous submissions, but an explicit retry after an ambiguous timeout may create a duplicate activity log.
- Preset and muscle-list catalog content is confirmed to come from `catalogo_listas_por_regi_o_e_fichas_de_treino_prontas.md`.

## Progress

### Stage 1 — Establish the Web PWA baseline

- [x] Move the active React Web/PWA application, source, public assets, and configuration to the repository root.
- [x] Remove the former Mobile/shared-package workspaces and unused SQLite application, routes, and dependencies.
- [x] Inspect root entry, Firebase routes, repositories, package scripts, tests, manifest, and service worker.
- [x] Preserve the existing `.env` contents while moving the file to the root and ensuring it remains ignored by Git.
- **Validation evidence:** Root test, build, and lint commands pass after consolidation.

### Stage 2 — Define domain contracts and validation

- [x] Implement Zod schemas and inferred types for profile, exercise, workout list, custom/preset sheets, muscle lists, active workout with remote execution progress, quick activity form, activity log, and daily check-in.
- [x] Enforce the briefing's field constraints and limits at schema boundaries.
- [x] Add focused tests for valid data, limits, conditional activity fields, and invalid input.
- **Validation evidence:** `npm run test --workspace=treino-abc-pro -- src/schemas/fitness.schemas.test.ts` passes (4 tests).

### Stage 3 — Build Firebase and authentication foundation

- [x] Configure the Firebase Web SDK and environment settings.
- [x] Implement Google sign-in, persisted-session loading, profile fetch/onboarding, and typed Zustand authentication state.
- [x] Implement typed Firestore repositories for the briefing's collection paths, including profile, sheet, active-workout, catalog, activity-log, and daily-check-in persistence.
- [x] Add Security Rules for private user-owned data and read-only public catalogs.
- [x] Verify private-data ownership and public-catalog access with the Firestore emulator.
- [ ] Verify authentication restoration and deployed-project behavior with Firebase configuration.
- **Status:** In progress. Firebase Web SDK `11.10.0` is installed; first-time sign-in uses a profile confirmation form for name and photo, as confirmed by the user.
- **Validation evidence:** Firestore ownership rules and transaction paths are verified in the emulator. Firebase credentials are not available in this workspace, so Google sign-in restoration and deployed-project behavior remain unverified.

### Stage 4 — Implement workout sources and management

- [x] Implement custom-sheet create, read, update, and delete flows within the specified limits.
- [x] Implement preset-sheet discovery, level/search filters, and preview using the approved catalog source.
- [x] Implement muscle-list discovery, filters, and preview.
- [x] Implement muscle-list selection and saving to custom sheets as specified.
- [x] Load and validate the approved exercise catalog from `catalogo_exercicios_musculacao.csv`.
- [x] Implement the activation service that deep-copies source content without mutating source templates.
- [x] Add focused tests for catalog filters, editable defaults, and source isolation.
- [x] Add Firestore repository integration tests for active-workout persistence and activity/check-in transactions.
- **Status:** Custom-sheet CRUD, preset discovery and activation, and muscle-list discovery and selection are implemented. The muscle-list flow creates a custom sheet from selected catalog lists. Repository transactions are verified against the Firestore emulator.
- **Validation evidence:** Catalog parsing/filtering, preset activation, muscle-list selection (including the five-list limit), editable exercise defaults, and deep-copy source-isolation tests pass.

### Stage 5 — Implement active workout execution and recovery

- [x] Implement active-list navigation, exercise completion, and per-exercise load/repetition overrides.
- [x] Persist validated per-list execution progress in the active-workout Firestore document; never write progress locally or queue offline mutations.
- [x] Confirm remote writes before reflecting successful changes and roll back optimistic completion state on failure.
- [x] Block the authenticated app and notify the user when connectivity is lost; leave login/profile setup accessible.
- [x] Verify that the active-workout screen rehydrates per-list progress returned by its Firestore repository.
- [x] Verify Firestore transaction behavior end-to-end with the Firestore emulator.
- **Status:** Core execution flow and repository-driven UI recovery are implemented; transaction behavior has been exercised against the emulator, while deployed-project behavior remains unverified.

### Stage 6 — Implement activity logs and daily check-ins

- [x] Implement strength-workout completion and immutable activity-log records.
- [x] Implement the unified cardio/one-off form with category-specific validation and calculations.
- [x] Derive `dateKey` from the browser-local date at activity time.
- [x] Create or update exactly one daily check-in per user/date, preserving activity count and activity types.
- [x] Ensure required writes succeed before clearing remote progress or showing completion.
- [x] Add focused tests for first and additional activities on a date, completion failures, and date boundaries.
- **Status:** Workout completion and quick cardio/one-off registration now atomically persist activity logs and daily check-ins. Completion advances to the next list and wraps to the first list; a single-list workout restarts that list. Repeated submissions are blocked while a request is in flight, but an explicit retry after an ambiguous timeout may create a duplicate, as approved.
- **Validation evidence:** Unit tests cover completion and check-in behavior; Firestore emulator tests exercise the real activity and workout-completion transactions.

### Stage 7 — Build Home, calendar, and metrics

- [x] Implement the active-workout card and quick activity entry.
- [x] Implement the monthly check-in calendar, activity-type indicators, and date details sorted by execution time.
- [x] Implement preset showcase and weekly-goal controls.
- [x] Implement month-to-date active days and attendance, current-month weekly active-day average, and consecutive-active-day streak.
- [x] Add tests for aggregation, month boundaries, and confirmed metric definitions.
- **Status:** The Home route now shows the active workout, quick activity entry, Sunday-first monthly calendar, selected-day activity details, current metrics, weekly-goal editor, and four approved preset cards. Preset data is loaded from Firestore when present and falls back to the approved source document only when the collection is empty.
- **Validation evidence:** Home metric/repository/UI tests, preset and muscle-list catalog tests, production build, lint, and Firestore emulator tests pass. Home check-ins sort in the app, avoiding a composite index requirement for the initial dashboard load; the selected-day activity history index is configured and deployment was accepted by Firebase.

### Stage 8 — Verify PWA quality and release readiness

- [ ] Verify mobile-responsive layouts, accessibility, and loading/empty/error states.
- [x] Verify service-worker registration and manifest/icon availability in a production browser preview.
- [x] Provide required 192px and 512px PNG manifest icons and precache built app assets.
- [ ] Verify PWA install prompt/installability on a supported browser and device.
- [x] Verify user isolation and private/public Firestore access behavior with emulator rules tests.
- [x] Run focused tests during implementation, followed by Web build, lint, and full tests.
- [x] Record actual command results, browser smoke-test results, and remaining limitations below.
- **Status:** In progress. The production preview activated the service worker, served valid 192px/512px PNG icons, and precached the built JavaScript/CSS shell. Offline navigation to an authenticated route fell back to the login shell after initial control. At CSS viewport widths from 256 to 331 px, the login view fits without horizontal overflow. The activity-day dialog traps keyboard focus, restores focus on close, and prevents background scrolling; its records link to a read-only activity detail route. Responsive navigation, compact card actions, workout-sheet editing, catalog filters/previews, active workout, account editing, and activity-entry modal workflows are implemented. Authenticated screens still need visual QA with a configured Firebase session; install-prompt behavior also remains unverified.

## Validation log

Entries before root consolidation record checks run in the former workspace layout. Current commands run from the project root.

| Date | Stage | Command or check | Result | Notes |
| --- | --- | --- | --- | --- |
| 2026-12-11 | Exercise prescription normalization and snapshots | Focused Vitest suite | Passed: 30 tests across 8 files | Covers canonical schema fields, legacy precedence/fallback, CSV parsing, personal-exercise normalization, editable sheet snapshots, and active-workout deep-copy behavior. |
| 2026-12-11 | Exercise prescription normalization and snapshots | `npm test` | 95 passed, 6 failed, 11 skipped (112 total) | The six failures are in pre-existing changes to layout and active-workout UI tests, outside this refactor's behavior. |
| 2026-12-11 | Exercise prescription normalization and snapshots | `npm run build`; `npm run lint` | Blocked by existing `HomeIcon` error | Both commands report `HomeIcon` is declared but unused in the already-modified `src/views/home/index.tsx`; no exercise-refactor-specific TypeScript or lint errors were reported. |
| 2026-12-05 | Domain/auth/snapshot foundation | Focused Vitest suite | Passed: 11 tests across 5 files | Covers product schemas, profile setup, login error display, and deep-copy isolation; local-storage tests were removed when the user selected online-only progress. |
| 2026-12-05 | Exercise catalog | `npm run test --workspace=treino-abc-pro -- src/data/exercise-catalog.test.ts` | Passed: 4 tests | Confirms all 77 CSV entries validate, quoted text is preserved, and malformed or duplicate records are rejected. |
| 2026-12-05 | Custom sheet and exercise picker | Focused Vitest suite | Passed: 6 tests across 2 files | Covers CSV parsing, search/group filters, and editable exercise prescription values in workout-list snapshots. |
| 2026-12-05 | Web baseline and implementation | `npm run test:web` | 66 passed, 7 failed (73 total) | All failures remain in legacy training schema and SQLite migration tests; new domain, auth, storage, catalog, and custom-sheet tests pass. |
| 2026-12-05 | Domain/auth/snapshot/storage foundation | Focused ESLint on changed source | Passed | No lint errors in the new/changed implementation files. |
| 2026-12-05 | Web bundle | `npm exec --workspace=treino-abc-pro -- vite build` | Passed | Existing vendor chunk-size and Zod annotation warnings remain. |
| 2026-12-05 | Web typecheck | `npm run build:web` | Blocked by baseline | Reports the existing TypeScript errors in legacy views/store; no errors were reported in the new custom-sheet/catalog implementation. |
| 2026-12-05 | Online-only active workout | Focused Vitest suite | Passed: 16 tests across 6 files | Covers remote progress hydration, completion and override writes, rollback/reporting on write failure, offline gating, schema, activation, catalog parsing, and custom-sheet UI. |
| 2026-12-05 | Online-only active workout | Focused ESLint | Passed | Changed active-workout, routing, gate, repository, and catalog source files pass lint. |
| 2026-12-05 | Web bundle | `npm exec --workspace=treino-abc-pro -- vite build` | Passed | Includes online-only behavior and Firestore-backed execution progress; existing chunk-size and Zod annotation warnings remain. |
| 2026-12-05 | Web full tests | `npm run test:web` | 67 passed, 7 failed (74 total) | Seven pre-existing failures remain in legacy training-schema and SQLite migration tests. |
| 2026-12-05 | Web typecheck | `npm run build:web` | Blocked by baseline | Existing errors remain in legacy views, store tests, and SQLite-era modules; none reported in the new active-workout/gate/repository code. |
| 2026-12-05 | Root consolidation | Single-platform cleanup | Completed | Moved the active Web app and React tooling to the repository root; removed the former Mobile/shared-package workspaces and the SQLite implementation; root `.env` was moved without reading its contents. |
| 2026-12-05 | Root consolidation | `npm test` | Passed: 19 tests across 8 files | Includes Firebase auth, schemas, catalog, custom sheets, active-workout persistence, and online-only gate tests. |
| 2026-12-05 | Root consolidation | `npm run build` | Passed | TypeScript and Vite production build succeeded; third-party annotation and bundle-size warnings remain. |
| 2026-12-05 | Root consolidation | `npm run lint` | Passed | ESLint completed with no findings. |
| 2026-12-05 | Authentication profile recovery | Focused repository tests | Passed: 3 tests | Incomplete legacy profile documents now route to profile setup and are repaired transactionally while preserving a valid weekly goal. |
| 2026-12-05 | Activity logs and daily check-ins | `npm test -- src/services/activity.service.test.ts src/repositories/activity.repository.test.ts src/repositories/active-workout.completion.test.ts src/views/quick-activity/index.test.tsx src/views/active-workout/index.test.tsx` | Passed: 14 tests across 5 files | Covers local date keys, cardio mapping, quick form validation, atomic first/additional check-ins, workout-list cycling, and completion UI errors. |
| 2026-12-05 | Activity logs and daily check-ins | `npm test` | Passed: 35 tests across 14 files | Full project suite passed after implementation. |
| 2026-12-05 | Activity logs and daily check-ins | `npm run build` | Passed | TypeScript and Vite production build succeeded; third-party annotation and bundle-size warnings remain. |
| 2026-12-05 | Activity logs and daily check-ins | `npm run lint` | Passed | ESLint completed with no findings. |
| 2026-12-05 | Home, calendar, metrics, and presets | Focused Vitest suite | Passed: 18 tests across 6 files | Covers approved catalog parsing, month-to-date aggregation, Sunday week boundaries, activity/check-in reads, weekly-goal updates, and preset search/preview/activation. |
| 2026-12-05 | Home, calendar, metrics, and presets | `npm run build` | Passed | TypeScript and Vite production build succeeded; third-party annotation and bundle-size warnings remain. |
| 2026-12-05 | Home, calendar, metrics, and presets | `npm run lint` | Passed | ESLint completed with no findings. |
| 2026-12-05 | Muscle-list discovery and sheet creation | Focused Vitest suite | Passed: 8 tests across 2 files | Covers approved catalog parsing, filters, exercise preview, sheet creation, five-list selection limit, title validation, and server-side sheet-limit errors. |
| 2026-12-05 | Muscle-list discovery and sheet creation | `npm run build` | Passed | TypeScript and Vite production build succeeded; third-party annotation and bundle-size warnings remain. |
| 2026-12-05 | Muscle-list discovery and sheet creation | `npm run lint` | Passed | ESLint completed with no findings. |
| 2026-12-05 | Current implementation | `npm test` | Passed: 53 tests across 19 files | Full Vitest suite passed. |
| 2026-12-05 | PWA responsive smoke check | `npm run build` | Passed | Production build succeeded; third-party Zod annotation and large-chunk warnings remain. |
| 2026-12-05 | PWA responsive smoke check | `npm run lint` | Passed | ESLint completed with no findings. |
| 2026-12-05 | PWA responsive smoke check | Production browser preview | Passed: login and shell checks | Service worker activated; manifest and SVG icon returned HTTP 200; cached `/login` shell remained accessible; fixed horizontal overflow at 288 CSS px. Install prompt and authenticated routes were not verified. |
| 2026-12-05 | Responsive navigation and accessibility | `src/components/layouts/firebase-page-layout.test.tsx` | Passed: 1 test | Confirms the navigation landmark is named and all authenticated destinations have accessible links. The navigation wraps at narrow widths. |
| 2026-12-05 | PWA installability | `src/data/pwa-manifest.test.ts` | Passed: 1 test | Confirms required manifest metadata and valid 192px/512px PNG icon dimensions. |
| 2026-12-05 | PWA installability | Production browser preview | Passed: manifest, assets, and offline shell | The worker cached the app HTML, manifest, icons, JavaScript, and CSS. After the page was controlled by the worker, offline navigation returned the login shell. Install-prompt event was not verified. |
| 2026-12-05 | Current implementation | `npm test` | Passed: 55 tests across 21 files | Full Vitest suite passed. |
| 2026-12-05 | Current implementation | `npm run build` | Passed | TypeScript and Vite production build succeeded; third-party annotation and large-chunk warnings remain. |
| 2026-12-05 | Current implementation | `npm run lint` | Passed | ESLint completed with no findings. |
| 2026-12-05 | Firestore security rules | `npm run test:rules` | Passed: 7 emulator tests | Uses demo project `demo-treino-abc-pro`; verifies owner-only private collections, immutable activity logs, valid check-in IDs, public read-only catalogs, and default deny. Firebase CLI 13 is used for compatibility with the available Java 17 runtime. |
| 2026-12-05 | Firestore repository integration | `npm run test:rules` | Passed: 10 emulator tests | Added real repository coverage for active-workout save/restore, multiple activities updating one check-in, ordered activity history, and atomic workout completion. Check-in rules now allow an owner to transactionally read a missing own-date document and permit owner-filtered list queries. |
| 2026-12-05 | Responsive and keyboard accessibility | `npm test -- src/views/home/index.test.tsx src/views/muscle-list-catalog/index.test.tsx` | Passed: 7 tests | Covers the Home activity dialog's initial focus, keyboard focus containment, Escape close, and focus restoration; removed fixed minimum widths from narrow-screen calendar and list-creation controls. Build and lint pass. |
| 2026-12-05 | Home Firestore index error | Focused repository tests and `npm run test:rules` | Passed: 4 unit tests and 10 emulator tests | Removed Firestore ordering from the daily check-in query and sorts by `dateKey` after reading. The Home no longer requires the missing check-in composite index; the activity-history composite index remains configured for selected-day details. |
| 2026-12-05 | Activity history Firestore index | `firebase deploy --only firestore:indexes --project labs-7cca1 --non-interactive` | Deploy command succeeded | Deployed the configured composite indexes to Firebase project `labs-7cca1`. Firestore may need time to finish building them; verify the activity-history index status is Enabled before retrying the calendar day query. |
| 2026-12-06 | Responsive UI workflows | `npm test` | Passed: 56 tests; 10 emulator tests skipped | Focused and complete UI/repository suite passed, including profile update preservation, custom-sheet editor tabs, active-workout blur persistence, catalog filters/previews, and activity modal behaviors. |
| 2026-12-06 | Responsive UI workflows | `npm run build` | Passed | TypeScript and production build succeeded. Existing Zod annotation and bundle-size warnings remain (largest generated JS chunk: 947.80 kB minified). |
| 2026-12-06 | Responsive UI workflows | `npm run lint` | Passed | ESLint completed with no findings. |
| 2026-12-06 | Responsive login smoke check | Browser at 288 CSS px | Passed | Login renders with the mobile icon-only action. Authenticated screens were not visually checked because this browser session has no configured Firebase login. |
| 2026-12-06 | Activity record details and catalog corrections | `npm test` | Passed: 62 tests; 10 emulator tests skipped | Covers read-only details for cardio, one-off, and strength summaries; activity ownership validation; calendar record navigation; icon-only close and card actions; list-selection cancellation and shared preview dialog; authentication-provided profile image. |
| 2026-12-06 | Activity record details and catalog corrections | `npm run build` | Passed | TypeScript and production build succeeded. Existing Zod annotation and bundle-size warnings remain (largest generated JS chunk: 953.79 kB minified). |
| 2026-12-06 | Activity record details and catalog corrections | `npm run lint` | Passed | ESLint completed with no findings. |
| 2026-12-06 | Active-workout cancellation | `npm test` | Passed: 64 tests; 10 emulator tests skipped | Verifies remote deletion on cancel and preserves the active workout while surfacing a deletion failure. |
| 2026-12-06 | Active-workout cancellation | `npm run build` | Passed | TypeScript and production build succeeded; existing Zod annotation and large bundle warnings remain. |
| 2026-12-06 | Active-workout cancellation | `npm run lint` | Passed | ESLint completed with no findings. |
| 2026-12-06 | Custom-sheet editor corrections | `npm test` | Passed: 66 tests; 10 emulator tests skipped | Covers save staying in the editor with success/error toasts, confirmed sheet deletion, icon-only delete/back actions, and the edited workout-sheet flows. |
| 2026-12-06 | Custom-sheet editor corrections | `npm run build` | Passed | TypeScript and production build succeeded; existing Zod annotation and large bundle warnings remain (largest generated JS chunk: 956.40 kB minified). |
| 2026-12-06 | Custom-sheet editor corrections | `npm run lint` | Passed | ESLint completed with no findings. |
| 2026-12-06 | Active-workout muscle-group grouping | `npm test` | Passed: 67 tests; 10 emulator tests skipped | Exercises are grouped by their primary muscle group in collapsible sections; tests verify independent group progress and the completed-group indicator. |
| 2026-12-06 | Active-workout muscle-group grouping | `npm run build` | Passed | TypeScript and production build succeeded; existing Zod annotation and large bundle warnings remain. |
| 2026-12-06 | Active-workout muscle-group grouping | `npm run lint` | Passed | ESLint completed with no findings. |

## Blockers and decisions

| Topic | Status | Decision / next action |
| --- | --- | --- |
| Offline Firestore writes | Resolved | Require connectivity for the authenticated app; use server reads and online transactions, block content offline with Sonner, and do not queue writes locally. |
| Activity submission retry/idempotency | Resolved | Prevent simultaneous in-flight submissions only. The user accepts that a manual retry after an ambiguous timeout may create a duplicate activity log. |
| Preset and muscle-list catalog content | Resolved | Use `catalogo_listas_por_regi_o_e_fichas_de_treino_prontas.md`; the source is parsed and validated against `catalogo_exercicios_musculacao.csv`. |
| Exercise prescription and snapshots | Resolved | `sets`, `reps`, and `weightKg` are canonical exercise properties; selecting an exercise copies them into an independent, editable workout-list snapshot. Legacy default aliases are read only as fallbacks when canonical properties are absent. |
| Firebase production integration | In progress | Emulator verifies ownership rules and core repository transactions; Google sign-in restoration and deployed-project behavior still need a configured Firebase project. |
