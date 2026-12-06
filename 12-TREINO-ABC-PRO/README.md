# Treino ABC Pro

Treino ABC Pro is a single-platform React PWA for workout-sheet management and active workout execution. The application uses Firebase Authentication and Firestore and requires an internet connection while authenticated.

## Setup

1. Install dependencies from the repository root with `npm install`.
2. Copy `.env.example` to `.env.local` and provide the Firebase Web app configuration.
3. Enable Google Authentication and create the Firestore database in the matching Firebase project.
4. Deploy Firestore security rules and composite indexes to the configured project.

Never commit `.env.local` or Firebase service-account credentials.

The Home check-in query sorts results in the app and does not require a composite index. The selected-day activity history query uses the `activity_logs` composite index in `firestore.indexes.json`; deploy it with `firebase deploy --only firestore:indexes --project YOUR_FIREBASE_PROJECT_ID`.

## Commands

Run all commands from this directory:

```bash
npm run dev
npm run build
npm run lint
npm test
npm run test:rules
```

`npm run test:rules` starts the Firestore emulator with a demo project and does not require Firebase credentials.

## Current implementation

- Google sign-in, persisted-session observation, profile setup, and user profile persistence.
- Firestore-backed custom workout-sheet CRUD, with validation and exercise defaults from `catalogo_exercicios_musculacao.csv`.
- Active-workout activation and execution progress, persisted through online Firestore transactions.
- Atomic workout completion and cardio/one-off activity registration, with immutable activity logs and one daily check-in per user/date.
- Home dashboard with a month-to-date activity calendar and metrics, configurable weekly goal, and preset-sheet showcase.
- Preset-sheet discovery, level/search filters, previews, and activation from the approved workout catalog.
- Muscle-list discovery, filters, exercise previews, selection of up to five lists, and custom-sheet creation.
- PWA manifest with 192px and 512px icons and a precached app shell.
- The authenticated app displays a Sonner notification and blocks app content while offline.

`npm run test:rules` runs Firestore emulator checks for ownership rules and repository transactions. Public catalog collections use the approved local catalog as a fallback only when the corresponding Firestore collection is empty. Google sign-in restoration and deployed-project behavior still require Firebase project configuration.

## Project layout

```text
src/            React application source
public/         PWA manifest, service worker, and icons
docs/           Development tracking and project documentation
.github/        Repository instructions and skills
```
