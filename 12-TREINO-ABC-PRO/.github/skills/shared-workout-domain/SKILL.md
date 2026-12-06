---
name: shared-workout-domain-rules
description: Workout, activity, execution, history, and daily check-in rules specified by the Treino ABC Pro product briefing. Use for any workout or activity feature.
---

# Workout and Activity Domain

Use the product requirements in `Briefing Técnico, Modelagem de Dados e Arquitetura.md` and `.github/instructions/arquitetura-core.md` as the source of truth. Do not invent business rules or add schema fields beyond those requirements. First inspect the implementation to distinguish current behavior from target requirements.

## Core concepts

- **Custom workout sheet**, **preset sheet**, and **muscle-group list** are source templates.
- **Active workout** is a deep-copied execution snapshot, separate from its source template.
- A sheet contains up to five lists; a list contains up to twenty exercises; a user may have up to five custom sheets or select up to five muscle-group lists.
- Exercise prescriptions include sets, repetition text, non-negative external load, and optional notes as defined by the briefing's Zod contracts.
- **Activity** types are strength training (`MUSCULACAO`), cardio (`CARDIO`), and one-off activity (`AVULSA`).
- **Activity log** records completed activity with exact timestamp, date key, type, and summary metrics.
- **Daily check-in** aggregates all activities for one user and calendar date.

## Source templates and active workout

- Activating a custom sheet, preset sheet, or selected muscle lists deep-copies the chosen content into `active_workouts`. Execution or reorder changes must not mutate the source.
- In the Web/PWA, persist in-progress execution in `active_workouts/{userId}` through online Firestore transactions. Do not store execution progress locally or queue writes for offline synchronization.
- Store completed exercise IDs, per-exercise load/repetition overrides, and start time in the active workout's per-list `executionProgress`.
- In the Web/PWA, block authenticated app use while offline and report connectivity loss with Sonner; login and profile setup remain accessible.
- On completion, create the historical activity log and update the day's check-in; clear that list's remote execution progress and advance to the next list only after required writes succeed.
- Do not add a series-by-series execution model, timer behavior, automatic load progression, or other workflow not specified in the briefing.

## Activity logging and daily check-ins

- Completing any supported activity creates or updates exactly one check-in for that user's `YYYY-MM-DD` date.
- Keep each completed activity as a historical record; later template edits must not retroactively alter it.
- Increment the day's activity count and retain activity types for calendar indicators when additional activities occur on that day.
- Use the exact field and validation contracts in the briefing for cardio and one-off activities. One-off activities require a non-empty title of at least two characters; duration is at least one minute. Cardio fields are conditional on category.
- Sort the selected day's activity details by execution timestamp.
- The Home metrics include configurable weekly goal, active days in the month, weekly average, and streak as described in the briefing. Do not decide unspecified streak semantics or date/timezone edge cases without an explicit requirement.

## Data access and validation

- Validate application data at boundaries with the relevant Zod schemas.
- Keep Firestore access in repositories and business orchestration in services; UI must not access Firestore directly.
- Scope private data to the authenticated user and enforce ownership with Security Rules.
- Surface persistence and validation errors. Do not report completion, discard remote progress, or show success when a required write failed.

## Ask before deciding

Ask a focused question when a change depends on an unspecified behavior that affects data contracts, persistence, security, or user experience. In particular, clarify streak calculation and timezone/date ownership if the implementation requires choosing semantics not already established by the code or product requirements.
