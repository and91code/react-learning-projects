# Core Product and Architecture Requirements

This document records the Web/PWA product architecture specified by `Briefing Técnico, Modelagem de Dados e Arquitetura.md`. It is the product target, not proof that every described feature or Firebase migration is implemented. Before changing existing code, inspect it and distinguish the current implementation from this target. Do not silently claim or assume that a planned feature is already available.

## Product scope

- Build a mobile-first installable Web PWA for workout-sheet management, strength training, cardio, and one-off activities.
- Completing any activity (strength, cardio, or one-off) creates or updates the single daily check-in for its `YYYY-MM-DD` date.
- The Home screen brings together the active workout, daily check-in calendar and metrics, quick activity registration, and preset workout discovery.
- Use the product language and domain terms in the briefing. Do not add product behaviors, fields, limits, or activity types that are not specified there.

## Data contracts and ownership

Use Zod schemas as validation boundaries for profile, exercise, workout list, custom sheet, preset sheet, muscle-list catalog, active workout including remote execution progress, quick activity form, activity log, and daily check-in. Keep inferred TypeScript types aligned with those schemas.

The briefing specifies these Firestore collections and ownership rules:

| Collection | Access and purpose |
| --- | --- |
| `users/{userId}` | Private profile and settings, including `weeklyGoal`. |
| `workout_sheets/{sheetId}` | Private user-owned custom sheets. Maximum five sheets per user. |
| `preset_sheets/{presetId}` | Public read-only curated workout sheets. |
| `muscle_lists/{listId}` | Public read-only muscle-group list catalog. |
| `active_workouts/{userId}` | Private user's single active workout snapshot. |
| `activity_logs/{logId}` | Private user's completed activity history. |
| `daily_checkins/{userId}_{YYYY-MM-DD}` | Private aggregate for that user's calendar day. |

Private records must be scoped to and authorized for the authenticated `userId`; enforce access in Firestore Security Rules as well as application queries. Public catalogs are read-only to clients. Do not redesign collection paths or ownership into a different layout without an explicit product decision.

Product validation limits in the briefing: at most five custom sheets; at most five lists per sheet; at most twenty exercises per list; at most five selected muscle lists. Exercise external load is non-negative. The quick activity form requires a title for `AVULSA`, duration of at least one minute, and follows the field-specific constraints in the briefing's schemas.

## Workout source and active execution

- Custom sheets, preset sheets, and muscle lists are source templates. Activating one deep-copies it into `active_workouts`; execution changes must never mutate the source.
- Persist execution progress in `active_workouts/{userId}` using server-confirmed Firestore transactions. Do not write progress to localStorage/IndexedDB or queue Firestore mutations offline.
- The authenticated app requires connectivity. On offline events, block authenticated content and display a Sonner notification; keep login and profile setup accessible.
- On workout completion, write an `activity_logs` entry, create or update that date's single `daily_checkins` aggregate, clear that list's remote execution progress, and advance `currentListIndex`.
- Coordinate related Firestore writes atomically where the operation requires both the activity log and check-in to stay consistent. Surface failures and do not report success before required writes complete.

## Activity history and check-ins

- A completed activity log is historical data with an exact execution timestamp, `dateKey`, activity type, and summary metrics. Changes to source sheets must not rewrite completed history.
- Maintain one daily check-in per user and date. Increment `activitiesCount` for additional activities that day and retain the activity types needed for calendar indicators.
- Derive calendar details and metrics from the stored activity/check-in data: configured weekly goal, streak, active days in the month, weekly average, and activity-type indicators.
- Order a selected day's activity details by `executedAt`.
- Keep date-key and metric calculations deterministic, including timezone handling consistent with the activity's date.

## Authentication and application layers

- Use Firebase Auth with Google sign-in. On startup, show a neutral loading state while the persisted Firebase session is checked; load the user's profile and then route to the authenticated Home. Never store Firebase ID tokens manually.
- Organize application concerns using the briefing's boundaries: Firebase configuration, Zod schemas, Zustand auth/application state, repositories for Firestore access, services for business orchestration and multi-document writes, shared UI components, and page-local UI.
- Repositories own Firestore reads/writes; views and UI components must not call Firestore directly.
- Services coordinate business operations such as source-to-active-workout cloning and activity-log/check-in writes. Keep validation at schema boundaries and propagate errors explicitly.
- Use React Hook Form with Zod resolvers for the specified forms.
- Use React, TypeScript, React Router, Tailwind utility classes, `cn()` (`clsx` + `tailwind-merge`), and shadcn/ui where appropriate to the existing Web app.
- A page Context contains only state values and their setters. Keep business operations and event handlers in component/page hooks, following the page pattern and the existing implementation where it does not conflict with the briefing.

## Verification and migration discipline

- Inspect the relevant implementation and tests before editing. Do not assume removed SQLite-era modules, routes, or data contracts remain part of the application.
- Preserve existing behavior unless the briefing explicitly changes it. Do not represent a route, feature, or schema as complete until implemented and tested.
- Verify changes with the narrowest applicable type-check, tests, or build. Never hide persistence, authentication, or validation errors behind success-shaped fallbacks.
