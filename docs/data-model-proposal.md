# GradPath data model proposal

> **Status:** This document preserves the earlier proposed design. The
> implemented application now uses Express, Prisma, and SQLite. See
> [the AI design review](./ai-design-review.md) and
> [the as-built UML model](./uml/current-data-model.puml) for the current
> implementation; this proposal has not been applied to the database.

## Current application and backlog

The project is a React 19 + TypeScript single-page application built with Vite
and Tailwind CSS. It currently has no server, database, ORM, migration system,
or automated test script. `src/App.tsx` contains the dashboard, login screen,
course/program catalogs, and feature state in one component. Course and program
data are hardcoded there; saved courses use `localStorage`; the demo login uses
`sessionStorage`; planned terms, the selected program, comparison state,
opportunities, and application documents are in memory.

The Figma MCP context for the referenced Make file returned a code-layer
resource pointer rather than inspectable layers or a screenshot. The separately
connected design frame is the GradPath login screen. The current source also
contains the dashboard and planning panels described by the open backlog.
Consequently, this proposal is based on the visible login/dashboard behavior,
the source code, and GitHub issues #1–#4; it does not assume unobserved Figma
states are authoritative.

## Proposed persistent entities

| Entity | Important attributes | Purpose |
| --- | --- | --- |
| `User` | `id`, `universityEmail`, `authSubject`, `createdAt` | GradPath identity, linked to a university identity-provider subject. Email is unique and must use the approved UNC Charlotte domain. |
| `AcademicPlan` | `id`, `userId`, `selectedProgramId`, `updatedAt` | One active plan per user and its selected graduate program. |
| `Program` | `id`, `name`, `college`, `totalCredits`, `active` | Reference catalog of graduate programs. |
| `ProgramRequirement` | `id`, `programId`, `name`, `type`, `minCredits`, `minCourses`, `minGpa`, `required` | Requirements used to show eligibility and calculate program progress, including how many alternatives must be completed. |
| `Course` | `id`, `code`, `title`, `credits` | Shared course catalog entry. |
| `RequirementCourse` | `requirementId`, `courseId` | Join entity for course-based requirements; supports programs requiring several courses or offering alternatives. |
| `StudentCourse` | `id`, `userId`, `courseId`, `term`, `grade`, `status`, `source`, `sourceRecordId`, `syncedAt` | Imported or manually recorded academic history. Retain the academic history when the target program changes. |
| `AcademicTerm` | `id`, `planId`, `year`, `season` | A term in the plan, e.g. Fall 2026. |
| `PlannedCourse` | `id`, `planId`, `termId`, `courseId` | A course assigned to a term in the roadmap. |
| `SavedCourse` | `planId`, `courseId`, `savedAt` | The reusable “course database” list already represented in the UI. |

### Relationships and multiplicities

- Each `User` owns exactly one active `AcademicPlan`; each plan belongs to one
  user.
- Each plan targets one `Program`; a program may be targeted by many plans.
- A `Program` has one or more `ProgramRequirement` records.
- `ProgramRequirement` and `Course` are many-to-many through
  `RequirementCourse`.
- `User` and `Course` are many-to-many through `StudentCourse`.
- A plan has zero or more `AcademicTerm` records; each term has zero or more
  `PlannedCourse` records.
- A course can appear in many planned terms and in many users' history.
- `SavedCourse` joins a plan to reusable courses independently of the roadmap.
- Program comparison is transient UI state in the current acceptance criteria;
  only the selected program is persisted. Persisting comparison sets would need
  a separate requirement.

The class diagram in `docs/uml/class-diagram.puml` captures the proposed
associations and multiplicities.

## Constraints and invariants

- Enforce unique `User.universityEmail` and `User.authSubject`; validate the
  institutional email domain at the authentication boundary, not only in the
  browser.
- Do not store a NinerNET password. Use the approved university identity
  provider and persist only its stable subject identifier and minimum needed
  profile data.
- Enforce one active `AcademicPlan` per user.
- Enforce unique course codes and unique `(programId, requirementName)`.
- Enforce unique `(requirementId, courseId)`, `(planId, year, season)`,
  `(planId, courseId)` for planned courses, and `(planId, courseId)` for saved
  courses.
- Deduplicate external course records by `(userId, source, sourceRecordId)`
  when the source provides a stable identifier.
- Require every term referenced by a planned course to belong to the same plan.
- Program switching must atomically change the plan's target program and clear
  its planned courses. It must not delete the user's academic history; progress
  is recalculated against the new program's requirements.
- Use a transaction for program switching so a failure cannot leave the plan
  pointing at a new program with an old schedule (or vice versa).
- Deduplicate DegreeWorks imports with a stable source record identifier when
  the integration provides one. The actual source identifier and sync model
  are not yet known.

The sequence diagram in `docs/uml/program-switch-sequence.puml` models the
program-switch story and its atomic persistence behavior.

## Backlog coverage

- **#1 Academic progress:** `Program`, `ProgramRequirement`, `Course`, and
  `StudentCourse` support requirements, completed-course matching, and progress
  calculation. The percentage should be derived from matched required credits
  or completed requirements, not stored as a mutable percentage.
- **#2 Switch graduate program:** update `AcademicPlan.selectedProgramId`,
  clear `PlannedCourse` entries transactionally, retain `StudentCourse`, and
  recalculate the displayed requirements/progress.
- **#3 Program comparison:** load at least two `Program` records and their
  requirements for side-by-side display; persist only the preferred program in
  `AcademicPlan` unless the product requires saved comparison sets.
- **#4 Login and DegreeWorks:** authenticate through the university identity
  provider, upsert `User`, then import/deduplicate `StudentCourse` records.
  DegreeWorks access and authorization are external integration dependencies.

## Assumptions and open requirements

1. **Authentication:** Issue #4 mentions accepting an email and password, but
   the UI says university/NinerNET credentials and implies automatic account
   creation. Confirm whether UNC Charlotte SSO is available and required. The
   app must not collect or persist institutional passwords itself.
2. **Email domain:** confirm the exact allowed domain(s) (for example,
   `charlotte.edu` versus additional university aliases) and whether email must
   be verified by SSO.
3. **DegreeWorks:** identify the supported API/export mechanism, access
   approval, consent requirements, refresh cadence, fields, error behavior,
   and retention/deletion policy. Do not promise automatic retrieval until
   this is confirmed.
4. **Progress calculation:** define treatment of electives, alternative
   requirements, transfer credits, repeated courses, in-progress courses,
   minimum grades/GPA, and whether progress is by credits or requirement count.
5. **Program switching:** Issue #2 says to clear the drag-and-drop schedule.
   Confirm whether saved catalog courses and application materials should also
   be cleared; this proposal keeps saved courses and academic history.
6. **Plan cardinality:** this proposal assumes one active plan per user. Confirm
   whether users need multiple plans or historical program plans.
7. **Academic terms:** confirm year/season representation, term catalog,
   timezone/date handling, and whether arbitrary custom terms are allowed.
8. **Privacy/compliance:** define data minimization, access controls, retention,
   account deletion, audit needs, and university policy before storing academic
   records.
9. **Application files/opportunities:** the UI currently shows local demo
   state, but issues #1–#4 do not specify durable file storage or saved
   opportunities. Those need explicit retention/security requirements before
   adding persistence entities.
10. **Backend boundary:** the repository is frontend-only. ORM credentials and
    privileged database access must never be embedded in the Vite client; a
    trusted API/serverless layer or a deliberately chosen Firebase client
    security model is needed.

## Database direction (selected, not implemented)

SQLite is the team's selected database. Prisma is the recommended ORM for the
relational model: it provides typed TypeScript access and schema-driven
migrations for SQLite. The ORM and database file must be accessed through a
trusted server/API layer; this repository currently has no such layer. SQLite
is a good fit for development and smaller deployments, but confirm expected
concurrency and hosting constraints before using it as the shared production
database for multiple students.

No database, ORM, migrations, initialization code, environment configuration,
or runtime persistence has been added. Implementation is waiting for explicit
team approval.
