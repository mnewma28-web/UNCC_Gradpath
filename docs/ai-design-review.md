# AI-generated design review

**Review date:** 2026-11-15

**Scope:** Current repository source, Prisma schema and migration, seed data,
README/database setup, and GitHub issues #1–#4. This is a design review, not a
production security audit.

## Current implementation

The application uses a React/TypeScript frontend, an Express API, Prisma 7, and
a local SQLite database. The as-built persistence model is documented in
[`uml/current-data-model.puml`](./uml/current-data-model.puml).

The persisted entities are:

- `Program`: unique name and college.
- `Course`: unique course code, title, and credit value.
- `ProgramRequirement`: joins one program to one course and assigns a
  category; `(programId, courseId)` is unique.
- `Student`: a demo student with an optional selected program.
- `CompletedCourse`: a student's completed course and completion time;
  `(studentId, courseId)` is unique.

The API persists program selection and completed courses and derives progress
from the selected program's requirements. Program comparison is UI state.
Application documents, saved opportunities, and any term schedule are not
persisted.

## Story and design observations

- **Issue #1 — academic progress:** implemented and closed. Progress is
  calculated from completed required-course credits.
- **Issue #2 — program switching:** partially implemented and open. The
  selected program is saved and progress is refreshed, but the schema has no
  schedule to clear and the application materials shown in the UI are demo
  state.
- **Issue #3 — program comparison:** partially implemented and open. Course
  requirements and credits are compared, and the preferred program can be
  saved. Admission requirements and prerequisites are absent from the catalog;
  comparisons are not saved.
- **Issue #4 — login and DegreeWorks:** not implemented and open. The login
  form sets a browser `sessionStorage` flag. The API has no authenticated user
  identity and reads/writes through one shared default demo student. There is
  no SSO or DegreeWorks integration.

The issue-linked Figma reference is a Figma Make file. Figma MCP did not return
a screenshot or inspectable design context for that file in this review, so no
visual-design claims are made here.

## Constraints and limitations to explain in a demonstration

- The API's shared default student is suitable only for the current demo; it
  does not isolate multiple users and is not production-ready.
- Do not collect or persist NinerNET passwords. Before implementing sign-in,
  the team must select and obtain approval for an institutional identity
  provider and define how its stable user identifier is mapped to a student.
- The seed catalog is sample content. Verify course names, credits, categories,
  prerequisites, and requirements against current official program sources
  before using it for advising.
- Progress currently treats each listed course as a required course and sums
  its credits. The model does not express alternatives, electives, minimum
  grades/GPA, transfer credit, repeated courses, or in-progress courses.
- The SQLite URL in `.env.example` is a local development database path. Each
  developer should use a local `.env` and keep database files out of Git.
  Integration tests create an isolated temporary database.
- No production database was accessed or changed during this review.

## Repository file and credential check

The current release tree does not track `prisma/dev.db`; `.gitignore` excludes
database files. A historical Git LFS entry for `prisma/dev.db` was found in
commit `c69a4d0`. A read-only audit of that object found only the application's
catalog/student tables, one student row, and no completed-course rows. Its
schema has no credential-like columns, and a local pattern scan of its text
fields found no credential or email matches. No credential was identified for
rotation. The old sample database object remains reachable in repository
history; removing it would require a coordinated history rewrite, which was
not performed.

## Assumptions requiring team review

1. Confirm whether the product needs one plan per student or multiple/historical
   plans before introducing a `User`/`AcademicPlan` model.
2. Confirm the required SSO provider, allowed email domains, account lifecycle,
   consent, and DegreeWorks API/export access before designing user identity or
   imported academic-history records.
3. Decide what program switching should clear. Issue #2 mentions schedules
   and application materials, while the current schema has neither as
   persisted data.
4. Define progress treatment for optional and alternative requirements,
   transfer and repeated credits, grades, GPA thresholds, and courses in
   progress.
5. Confirm whether comparison selections, opportunities, and application
   documents should persist, and define ownership, access control, storage,
   retention, and deletion requirements before adding those entities.
6. Confirm expected hosting and concurrency before choosing anything beyond
   local SQLite for shared deployment.

## UML deliverables

The current model and completed-course flow are documented in the as-built
diagrams linked from the repository README. The existing
[`class-diagram.puml`](./uml/class-diagram.puml) and
[`program-switch-sequence.puml`](./uml/program-switch-sequence.puml) remain
proposals; they describe a richer plan/schedule design than the current
database. They have been preserved rather than silently treated as
implementation.

This review recommends no ORM, migration, database configuration, or
production-data changes. Any future model expansion requires team approval and
review of the assumptions above.
