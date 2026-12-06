# GradPath data model proposal

> **Status:** This document preserves the earlier proposed design. The
> implemented application now uses Express, Prisma, and SQLite. See
> [the AI design review](./ai-design-review.md) and
> [the as-built UML model](./uml/current-data-model.puml) for the current
> implementation; this proposal has not been applied to the database. The
> proposed model and switching behavior below are historical design options,
> not the as-built schema or behavior.

## Current application and backlog

The project is a React 19 + TypeScript single-page application built with Vite
and Tailwind CSS, with an Express API, Prisma, and SQLite. `src/App.tsx` contains
the dashboard, login screen, course/program catalogs, and feature state in one
component. Course and program data are hardcoded there. GradPath accounts,
hashed passwords, sessions, the selected program, completed and in-progress
courses, planned terms, and saved courses are persisted by the API in SQLite;
the browser uses an HTTP-only session cookie and does not persist account or
plan data in Web Storage.
Comparison state, opportunities, and application documents remain demo state
in memory. DegreeWorks integration is not implemented.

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
| `User` | `id`, `universityEmail`, `passwordHash` or `authSubject`, `createdAt` | GradPath identity. The current email/password implementation stores an app-managed password hash; an approved university identity provider could replace it in a future SSO integration. Email is unique and must use the approved UNC Charlotte domain. |
| `Session` | `id`, `userId`, `tokenHash`, `expiresAt`, `createdAt` | Server-managed login session. Only a hash of the random session token is stored. |
| `AcademicPlan` | `id`, `userId`, `selectedProgramId`, `updatedAt` | One active plan per user and its selected graduate program. The current implementation stores the selected program, term course codes, and saved course codes as validated plan data on the user record. |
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

- Enforce a unique user email and validate the institutional email domain at
  the authentication boundary, not only in the browser.
- Store only a password hash for GradPath-managed passwords; never collect or
  store NinerNET passwords. If SSO is adopted, persist only its stable subject
  identifier and the minimum needed profile data.
- Enforce one active `AcademicPlan` per user.
- Enforce unique course codes and unique `(programId, requirementName)`.
- Enforce unique `(requirementId, courseId)`, `(planId, year, season)`,
  `(planId, courseId)` for planned courses, and `(planId, courseId)` for saved
  courses.
- Deduplicate external course records by `(userId, source, sourceRecordId)`
  when the source provides a stable identifier.
- Require every term referenced by a planned course to belong to the same plan.
- The original proposal suggested clearing planned courses during a switch.
  The implemented behavior instead retains planned terms and course history
  while recalculating progress against the newly selected program.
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
- **#2 Switch graduate program:** the implementation updates the student's
  selected program, retains course history and the saved term plan, and
  recalculates the displayed requirements/progress.
- **#3 Program comparison:** load at least two `Program` records and their
  requirements for side-by-side display; persist only the preferred program in
  `AcademicPlan` unless the product requires saved comparison sets.
- **#4 Login and DegreeWorks:** GradPath email/password accounts, server-side
  sessions, and per-user plan persistence are implemented. DegreeWorks
  import/deduplication remains future work; access and authorization are
  external integration dependencies.

## Assumptions and open requirements

1. **Authentication:** GradPath currently accepts app-managed passwords and
   limits account email addresses to `@charlotte.edu`. It does not verify email
   ownership, and these passwords must not be NinerNET credentials. Confirm
   whether UNC Charlotte SSO or email verification is required before
   production use.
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
10. **Backend boundary:** database access runs through the Express API; Prisma
    and database credentials must remain server-side and must never be
    embedded in the Vite client.

## Database direction

SQLite is the team's selected database. Prisma is the recommended ORM for the
relational model: it provides typed TypeScript access and schema-driven
migrations for SQLite. The account/session tables, initial user plan storage,
and Prisma migration are implemented. The broader academic-history,
requirements, and course entities above remain a proposal. SQLite is suitable
for development and smaller deployments, but confirm expected concurrency,
durable hosting, and backup requirements before using it as the shared
production database for multiple students.

DegreeWorks retrieval and email ownership verification still require approved
university integrations and are outside the current authentication work.
