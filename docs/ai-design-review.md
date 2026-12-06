# AI-generated design review

**Review date:** 2026-12-06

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
- `User` and `Session`: Gradpath account, password hash, and hashed session
  tokens.
- `Student`: a user-linked student record with an optional selected program.
- `CompletedCourse`: a student's completed course and completion time;
  `(studentId, courseId)` is unique.
- `InProgressCourse`: a student's current course;
  `(studentId, courseId)` is unique.

The API persists program selection and course history per user. The course
roadmap and saved courses are stored as validated JSON in `User.planData`.
Switching programs updates the selected program and the plan's program label;
the term assignments, saved courses, and course history remain intact.
Progress is recalculated from the newly selected program's requirements.
Program comparison is UI state. Application documents and saved opportunities
are not persisted.

## Story and design observations

- **Issue #1 — academic progress:** implemented and closed. Progress is
  calculated from completed required-course credits.
- **Issue #2 — program switching:** the selector saves the selected program,
  refreshes progress, and preserves completed courses, in-progress courses,
  and the saved term plan. Application materials shown in the UI remain demo
  state and are not changed by program selection.
- **Issue #3 — program comparison:** partially implemented and open. Course
  requirements and credits are compared, and the preferred program can be
  saved. Admission requirements and prerequisites are absent from the catalog;
  comparisons are not saved.
- **Issue #4 — login and DegreeWorks:** local Gradpath email/password
  registration and server-side sessions are implemented. Accounts are limited
  to `@charlotte.edu`, but email ownership is not verified and this is not
  university SSO. DegreeWorks integration remains unimplemented.

The issue-linked Figma reference is a Figma Make file. Figma MCP did not return
a screenshot or inspectable design context for that file in this review, so no
visual-design claims are made here.

## Constraints and limitations to explain in a demonstration

- Gradpath-managed passwords are hashed and are not NinerNET credentials.
  Before production use, decide whether institutional SSO and email ownership
  verification are required and review account recovery and lifecycle.
- The seed catalog is sample content. Verify course names, credits, categories,
  prerequisites, and requirements against current official program sources
  before using it for advising.
- Progress currently treats each listed course as a required course and sums
  completed credits. In-progress courses are shown separately and do not yet
  count toward completed-credit progress. The model does not express
  alternatives, electives, minimum grades/GPA, transfer credit, or repeated
  credits.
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
   plans before replacing the current single `User.planData` plan.
2. Confirm the required SSO provider, allowed email domains, account lifecycle,
   consent, and DegreeWorks API/export access before designing user identity or
   imported academic-history records.
3. Program switching preserves completed/in-progress course records and the
   saved term plan. Confirm whether application materials should also be
   program-specific or preserved; they remain demo state for now.
4. Define progress treatment for optional and alternative requirements,
   transfer and repeated credits, grades, GPA thresholds, and whether
   in-progress credits should contribute to progress.
5. Confirm whether comparison selections, opportunities, and application
   documents should persist, and define ownership, access control, storage,
   retention, and deletion requirements before adding those entities.
6. Confirm expected hosting and concurrency before choosing anything beyond
   local SQLite for shared deployment.

## UML deliverables

The current model and completed-course flow are documented in the as-built
diagrams linked from the repository README. The program-switch sequence
documents the current behavior: the selected program changes while course
history and the user's saved term plan remain intact. The separate
[`class-diagram.puml`](./uml/class-diagram.puml) remains an earlier proposal
and should not be read as the current Prisma schema.

No production database was accessed or changed while documenting these
updates. Review the assumptions above before connecting institutional identity
or using the sample catalog for advising.
