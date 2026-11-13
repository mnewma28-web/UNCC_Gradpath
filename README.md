# UNCC Gradpath

UNCC Gradpath is a graduate-planning web app built with React and Vite. The repository also includes a small Java Swing program selector.

## Install and run the web app

Install Node.js 22.12+ and pnpm, then run:

```sh
pnpm install
pnpm dev
```

`pnpm dev` generates the Prisma client and starts the Vite frontend and Express API together. Open the local URL printed by Vite. The API listens on port 3001, and `/api` requests from Vite are proxied to it.

Copy `.env.example` to `.env` to override the local SQLite database URL. Prisma's schema is in `prisma/schema.prisma`; create models and migrations as the application data requirements are defined.

To run the frontend production build, use `pnpm build`. To run the API by itself, use `pnpm start:server`.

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
