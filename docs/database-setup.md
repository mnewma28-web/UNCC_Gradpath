# Local database setup and verification

The project uses SQLite through Prisma. No separate SQLite application or
database server is required for local development.

## Set up your local database

1. Install Node.js 22.12 or newer and pnpm.
2. From the repository root, install project dependencies:

   ```sh
   pnpm install
   ```

3. Create your own local environment file from the shared example. In
   PowerShell:

   ```powershell
   Copy-Item .env.example .env
   ```

   The example sets `DATABASE_URL="file:./prisma/dev.db"`. Keep `.env` on your
   computer; `.gitignore` excludes it. Share configuration changes by updating
   `.env.example`, and never put credentials in Git.

4. Start the API and frontend:

   ```sh
   pnpm dev
   ```

   This generates the Prisma client, applies migrations, seeds the sample
   program catalog, and starts both services. Vite prints the frontend URL; the
   API listens on port 3001.

5. Check the API and SQLite connection by visiting
   [http://localhost:3001/api/health](http://localhost:3001/api/health). A
   successful response is:

   ```json
   {"status":"ok"}
   ```

The health endpoint executes a `SELECT 1` query through Prisma. It verifies
that the API can reach its configured database; it does not verify application
models, migrations, or saved user data.

6. Create an account with an `@charlotte.edu` email and a Gradpath password,
   then choose a target program. Do not use a NinerNET password; this is not
   university single sign-on. Mark courses complete or in progress in the
   requirements list, and plan terms in the roadmap. Course history and the
   account's saved term plan are retained when switching programs.

## Keeping the schema consistent

When changing the Prisma schema, create and commit a migration with the schema
change:

```sh
pnpm exec prisma migrate dev --name describe_the_change
```

Commit both `prisma/schema.prisma` and the generated migration directory.
`pnpm dev` applies committed migrations with `prisma migrate deploy` and then
runs the idempotent seed script. The seed includes program credit totals,
admission requirements, prerequisites, and official information-source links
for the comparison view. Each developer should use a local `.env` and
local SQLite file; do not share database files or point this workflow at a
production database.

The integration tests use a temporary SQLite database under
`.tmp-gradpath-test-*`; they do not use the development database. Run them with
`pnpm test`. The persistence test reconnects with a new Prisma client and
verifies that switching the selected program preserves completed courses,
in-progress courses, and the authenticated user's saved term plan.

## Team database verification

The team roster below is based on the visible assignees of the current
repository's open stories. The current workspace's check was observed directly;
the other results are recorded as reported by the team.

| Member | Connection test performed | Result |
| --- | --- | --- |
| `spate334` (current workspace) | `GET http://localhost:3001/api/health` | **Passed** — returned `{"status":"ok"}`. |
| `mnewma28-web` | Reported `GET http://localhost:3001/api/health` after `pnpm dev`. | **Passed (reported)** — returned `{"status":"ok"}`. |
| `kmoor206-collab` | Reported `GET http://localhost:3001/api/health` after `pnpm dev`. | **Passed (reported)** — returned `{"status":"ok"}`. |
| `awrig137-max` | Reported `GET http://localhost:3001/api/health` after `pnpm dev`. | **Passed (reported)** — returned `{"status":"ok"}`. |

This table records local development checks, not access to a shared or
production database. Do not copy another person's `.env` or database file.
