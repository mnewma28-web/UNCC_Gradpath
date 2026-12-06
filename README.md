# UNCC Gradpath

UNCC Gradpath is a graduate-planning web app built with React and Vite. The repository also includes a small Java Swing program selector.

## Install and run the web app

Install Node.js 22.12+ and pnpm, then run:

```sh
pnpm install
pnpm dev
```

`pnpm dev` generates the Prisma client, applies pending SQLite migrations, seeds the sample programs and courses, and starts the Vite frontend and Express API together. The migration and seed are safe to rerun, so program selections and completed courses remain stored in SQLite across restarts. Open the local URL printed by Vite. The API listens on port 3001, and `/api` requests from Vite are proxied to it.

Copy `.env.example` to `.env` to override the local SQLite database URL. Prisma's schema is in `prisma/schema.prisma`. To prepare the database without starting the app, run:

```sh
pnpm exec prisma migrate dev --name academic_progress
pnpm exec prisma db seed
```

The seed is configured in `prisma.config.ts` and can be run repeatedly. It currently uses the program/course catalog already shown in the UI as seed content; confirm the catalog against official UNC Charlotte requirements before treating it as authoritative.

To run the frontend production build, use `pnpm build`. To run the API by itself, use `pnpm start:server`.

## Academic progress API

The API uses a default demo student (`default-student`) because authentication is not yet connected. All routes use the SQLite database; progress is calculated from the selected program's requirement rows and the student's completed courses for each request.

| Method and path | Purpose |
| --- | --- |
| `GET /api/programs` | List programs and their required-credit totals |
| `GET /api/programs/:programId/requirements` | Get a program and its course requirements |
| `GET /api/student` | Get or create the default student |
| `PUT /api/student/program` | Set the selected program with `{ "programId": "..." }` |
| `POST /api/student/completed-courses` | Add a completed course with `{ "courseId": "..." }` |
| `DELETE /api/student/completed-courses/:courseId` | Remove a completed course |
| `GET /api/student/progress` | Get `{ program, creditsCompleted, creditsRequired, percentComplete, completedCourses, remainingCourses }` |

Example requests (run with the API on port 3001):

```sh
curl http://localhost:3001/api/programs
curl http://localhost:3001/api/student
curl http://localhost:3001/api/programs/PROGRAM_ID/requirements
curl -X PUT http://localhost:3001/api/student/program -H "Content-Type: application/json" -d "{\"programId\":\"PROGRAM_ID\"}"
curl -X POST http://localhost:3001/api/student/completed-courses -H "Content-Type: application/json" -d "{\"courseId\":\"COURSE_ID\"}"
curl http://localhost:3001/api/student/progress
curl -X DELETE http://localhost:3001/api/student/completed-courses/COURSE_ID
```

PowerShell examples:

```powershell
Invoke-RestMethod http://localhost:3001/api/programs
Invoke-RestMethod http://localhost:3001/api/student
$programId = (Invoke-RestMethod http://localhost:3001/api/programs)[0].id
Invoke-RestMethod -Method Put -Uri http://localhost:3001/api/student/program -ContentType "application/json" -Body (@{ programId = $programId } | ConvertTo-Json)
Invoke-RestMethod http://localhost:3001/api/student/progress
$requirementsUrl = "http://localhost:3001/api/programs/$programId/requirements"
$courseId = (Invoke-RestMethod $requirementsUrl).requirements[0].course.id
Invoke-RestMethod -Method Post -Uri http://localhost:3001/api/student/completed-courses -ContentType "application/json" -Body (@{ courseId = $courseId } | ConvertTo-Json)
Invoke-RestMethod -Method Delete -Uri "http://localhost:3001/api/student/completed-courses/$courseId"
```

## Automated tests and linting

Run the API data-access tests and workspace checks with:

```sh
pnpm test
pnpm lint
pnpm typecheck
```

The tests use Node's built-in test runner and a temporary SQLite database under an ignored `.tmp-gradpath-test-*` directory. They apply the project migrations to that database and remove it after the run; they do not use `prisma/dev.db`. The successful persistence test reconnects through a new Prisma client and verifies the saved records remain available.

## Submission documentation

- [Database setup and team configuration](docs/database-setup.md)
- [AI-generated design review and assumptions for team review](docs/ai-design-review.md)
- [As-built Prisma class diagram](docs/uml/current-data-model.puml) and [rendered SVG](docs/uml/current-data-model.svg)
- [Completed-course persistence sequence diagram](docs/uml/completed-course-sequence.puml) and [rendered SVG](docs/uml/completed-course-sequence.svg)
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
