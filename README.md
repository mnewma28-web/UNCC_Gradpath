# UNCC Gradpath

UNCC Gradpath is a graduate-planning web app built with React and Vite. The repository also includes a small Java Swing program selector.

## Install and run the web app

Install Node.js 22.12+ and pnpm, then run:

```sh
pnpm install
pnpm dev
```

`pnpm dev` generates the Prisma client, applies pending SQLite migrations, seeds the sample programs and courses, and starts the Vite frontend and Express API together. Account-specific program selection, completed and in-progress courses, and the term plan persist in SQLite across restarts and program switches. Open the local URL printed by Vite. The API listens on port 3001, and `/api` requests from Vite are proxied to it.

Copy `.env.example` to `.env` to override the local SQLite database URL. Prisma's schema is in `prisma/schema.prisma`. To prepare the database without starting the app, run:

```sh
pnpm exec prisma migrate dev --name academic_progress
pnpm exec prisma db seed
```

The seed is configured in `prisma.config.ts` and can be run repeatedly. It currently uses the program/course catalog already shown in the UI as seed content; confirm the catalog against official UNC Charlotte requirements before treating it as authoritative.

To run the frontend production build, use `pnpm build`. To run the API by itself, use `pnpm start:server`.

## Academic progress API

Student routes require an authenticated Gradpath session. Sign-up accepts `@charlotte.edu` addresses and Gradpath-managed passwords; this is not NinerNET SSO. Each account is linked to its own student record. Program progress is calculated from that student's completed and in-progress courses. The term plan and saved courses are stored in the account's validated `planData`.

| Method and path | Purpose |
| --- | --- |
| `POST /api/auth/signup` | Create an account with `{ "email": "...@charlotte.edu", "password": "...", "rememberMe": false }` |
| `POST /api/auth/login` | Sign in and receive a session cookie |
| `GET /api/auth/me` | Get the authenticated account and saved plan |
| `POST /api/auth/logout` | End the current session |
| `PUT /api/plan` | Save the authenticated user's term plan and saved courses |
| `GET /api/programs` | List programs and their required-credit totals |
| `GET /api/programs/:programId/requirements` | Get a program and its course requirements |
| `GET /api/student` | Get the authenticated user's student record |
| `PUT /api/student/program` | Set the selected program with `{ "programId": "..." }` |
| `GET /api/student/academic-history` | List completed and in-progress courses for the student |
| `POST /api/student/completed-courses` | Add a completed course with `{ "courseId": "..." }` |
| `DELETE /api/student/completed-courses/:courseId` | Remove a completed course |
| `POST /api/student/in-progress-courses` | Mark a course in progress with `{ "courseId": "...", "term": "Fall 2026" }` |
| `DELETE /api/student/in-progress-courses/:courseId` | Remove the in-progress status |
| `GET /api/student/progress` | Get `{ program, creditsCompleted, creditsRequired, percentComplete, completedCourses, inProgressCourses, remainingCourses }` |

Public endpoint examples (run with the API on port 3001):

```sh
curl http://localhost:3001/api/health
curl http://localhost:3001/api/programs
```

PowerShell examples:

```powershell
Invoke-RestMethod http://localhost:3001/api/health
Invoke-RestMethod http://localhost:3001/api/programs
```

## Automated tests and linting

Run the API data-access tests and workspace checks with:

```sh
pnpm test
pnpm lint
pnpm typecheck
```

The tests use Node's built-in test runner and a temporary SQLite database under an ignored `.tmp-gradpath-test-*` directory. They apply the project migrations to that database and remove it after the run; they do not use `prisma/dev.db`. The persistence test reconnects through a new Prisma client and verifies completed courses, in-progress courses, and the user's saved term plan remain available after a program switch.

## Submission documentation

- [Database setup and team configuration](docs/database-setup.md)
- [AI-generated design review and assumptions for team review](docs/ai-design-review.md)
- [As-built Prisma class diagram](docs/uml/current-data-model.puml) and [rendered SVG](docs/uml/current-data-model.svg)
- [Completed-course persistence sequence diagram](docs/uml/completed-course-sequence.puml) and [rendered SVG](docs/uml/completed-course-sequence.svg)
- [Program-switch sequence diagram](docs/uml/program-switch-sequence.puml) and [rendered SVG](docs/uml/program-switch-sequence.svg)
- The earlier proposed design remains in [docs/data-model-proposal.md](docs/data-model-proposal.md) and its [proposed class diagram](docs/uml/class-diagram.puml).

## Program selector

`ProgramSwitcher.java` provides a desktop dropdown for Computer Science, MBA, Data Science, Engineering, and PhD. Select a program and click **Submit** to see your selection.

Install a JDK, then launch it from the repository root:

```sh
javac ProgramSwitcher.java
java ProgramSwitcher
```

## Test the program selector

Compile and run the two tests (program options/default selection and submitting a selection):

```sh
mkdir out
javac -d out ProgramSwitcher.java ProgramSwitcherTest.java
java "-Djava.awt.headless=true" -cp out ProgramSwitcherTest
```

The test runner reports `Passed 2 tests.` when both pass.
