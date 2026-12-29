# Crossfit Logger

A web app for logging CrossFit workouts and following progress. It works on phones, where it can be installed as an app, and is available in English and Ukrainian.

## Features

- **Exercises** — log weight, reps, sets and notes for 27 exercises. Barbell exercises are measured in kg, bodyweight ones in reps. Several sets can be logged at once or repeated from the last time, also with added weight for bodyweight exercises. Each exercise has its history, personal record, records for 1, 3, 5 and 10 reps, and working weights as percentages of the estimated 1RM.
- **WODs** — a shared board of workouts (For Time, AMRAP, EMOM, Tabata or custom). Everyone can add a WOD and log their result, scaled or Rx; only the author can delete a WOD or a result.
- **Analytics** — estimated 1RM, best result, weekly volume and progress in percent, for periods from 7 days to a year. Your own line stands out, and others can be picked for comparison.
- **Timer** — AMRAP, EMOM, For Time and Tabata with sound signals. It keeps the screen on and the time right even after the phone was locked. Works without signing in.

Exercise history is visible to all signed-in users in the analytics, and WODs with their results are shared too. Only the owner can change their records.

## Tech stack

| Part     | Main tools                                                                |
| -------- | ------------------------------------------------------------------------- |
| Frontend | React 19, TypeScript, Vite, MUI, TanStack Query, Jotai, Recharts, i18next |
| Backend  | Node.js, Express 5, TypeScript, MongoDB with Mongoose, Zod                |
| Both     | Clerk for authentication, Vitest, ESLint, Prettier, pnpm                  |

## Getting started

You need Node.js 22.13 or newer (22.x or 24.x), pnpm 12, a MongoDB database and a [Clerk](https://clerk.com) application.

The frontend and the backend are two separate projects, each with its own dependencies.

**1. Backend.** Create `backend/.env.local`:

```
MONGODB_URI=your_mongodb_connection_string
CLERK_PUBLISHABLE_KEY=your_clerk_publishable_key
CLERK_SECRET_KEY=your_clerk_secret_key
```

`PORT` (3001 by default) and `FRONTEND_URL` (the address of the deployed frontend, for CORS) are optional locally.

```bash
cd backend
pnpm install
pnpm dev
```

**2. Frontend.** Create `frontend/.env.local`:

```
VITE_CLERK_PUBLISHABLE_KEY=your_clerk_publishable_key
VITE_API_URL=http://localhost:3001
```

`VITE_API_URL` is where the development server sends API requests; `http://localhost:3001` is the default.

```bash
cd frontend
pnpm install
pnpm dev
```

The app opens at `http://localhost:5173`.

## Checks

Run in `frontend/` or `backend/`:

| Command          | What it does                                                                              |
| ---------------- | ----------------------------------------------------------------------------------------- |
| `pnpm test`      | Tests. The backend ones download MongoDB on the first run and never use your own database |
| `pnpm lint`      | ESLint                                                                                    |
| `pnpm build`     | Production build                                                                          |
| `pnpm typecheck` | Types, including tests (backend only)                                                     |

`pnpm install` also turns on a Git hook that runs ESLint and checks the formatting before each commit. GitHub Actions runs all the checks on every push.

## Project structure

```
backend/
├── src/
│   ├── server.ts       # Connects to the database and starts the app
│   ├── app.ts          # Express app: middleware and routes
│   ├── routes/         # Exercises and WODs, with request validation schemas
│   ├── middleware/     # Authentication, validation, errors
│   ├── services/       # User names from Clerk
│   └── models/         # Mongoose models
└── test/               # API tests

frontend/src/
├── pages/              # Exercises, Wods, Dashboard (analytics), Timer
├── components/         # Layout and route guards
├── api/                # API client and React Query hooks
├── locales/            # Translations
└── types/, utils/, hooks/, theme/
```

The list of exercises is kept in two places that must match: `backend/src/models/Exercise.ts` and `frontend/src/types/exercise.ts`.

## API

All routes except `/health` need a Clerk session token in the `Authorization: Bearer` header.

| Method | Path                                    | Description                                              |
| ------ | --------------------------------------- | -------------------------------------------------------- |
| GET    | `/health`                               | 200 when the database is connected, 503 when it is not   |
| GET    | `/api/exercises`                        | Your exercises                                           |
| GET    | `/api/exercises/:name`                  | One of your exercises                                    |
| POST   | `/api/exercises/:name/entries`          | Log 1–10 entries at once; creates the exercise if needed |
| POST   | `/api/exercises`                        | Log one entry (used by older versions of the app)        |
| DELETE | `/api/exercises/:name`                  | Delete an exercise with its history                      |
| PUT    | `/api/exercises/:name/entries/:entryId` | Change an entry                                          |
| DELETE | `/api/exercises/:name/entries/:entryId` | Delete an entry                                          |
| GET    | `/api/exercises/analytics/:name`        | Everyone's history of an exercise                        |
| GET    | `/api/wods`                             | The latest 200 WODs with results                         |
| POST   | `/api/wods`                             | Add a WOD                                                |
| DELETE | `/api/wods/:id`                         | Delete your WOD                                          |
| POST   | `/api/wods/:id/results`                 | Log your result                                          |
| DELETE | `/api/wods/:id/results/:resultId`       | Delete your result                                       |

Dates are calendar days in the `YYYY-MM-DD` form, stored as UTC midnight.

## Deployment

Both parts run on [Render](https://render.com). The frontend is built from `frontend/Dockerfile`, which needs `VITE_CLERK_PUBLISHABLE_KEY` and `VITE_API_URL` at build time. The backend runs `pnpm build` and `pnpm start`, and needs the variables above plus `FRONTEND_URL`.

## License

[MIT](frontend/LICENSE)
