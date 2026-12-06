import assert from "node:assert/strict"

import { execFileSync } from "node:child_process"

import { mkdtemp, rm } from "node:fs/promises"

import { join, relative, resolve, sep } from "node:path"

import { after, before, beforeEach, test } from "node:test"

import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3"

import { Prisma, PrismaClient } from "../src/generated/prisma/client.js"

const projectRoot = resolve(import.meta.dirname, "../..")

let testDirectory = ""

let prisma: PrismaClient | undefined
let testDatabaseUrl = ""

function getPrisma(): PrismaClient {
  if (!prisma) throw new Error("Test database was not initialized")
  return prisma
}

before(async () => {
  testDirectory = await mkdtemp(join(projectRoot, ".tmp-gradpath-test-"))

  const databasePath = join(testDirectory, "test.db")

  const relativeDatabasePath = relative(projectRoot, databasePath)
    .split(sep)
    .join("/")

  testDatabaseUrl = `file:./${relativeDatabasePath}`

  execFileSync(
    process.execPath,

    [
      join(projectRoot, "node_modules", "prisma", "build", "index.js"),

      "migrate",

      "deploy",

      "--schema",

      join(projectRoot, "prisma", "schema.prisma"),
    ],

    {
      cwd: projectRoot,

      env: { ...process.env, DATABASE_URL: testDatabaseUrl },

      stdio: "pipe",
    },
  )

  prisma = new PrismaClient({
    adapter: new PrismaBetterSqlite3({ url: testDatabaseUrl }),
  })
})

beforeEach(async () => {
  const database = getPrisma()

  await database.completedCourse.deleteMany()

  await database.programRequirement.deleteMany()

  await database.student.deleteMany()

  await database.course.deleteMany()

  await database.program.deleteMany()
})

after(async () => {
  try {
    await prisma?.$disconnect()
  } finally {
    if (testDirectory) await rm(testDirectory, { recursive: true, force: true })
  }
})

test("persists a selected program, its requirements, and a completed course after reconnecting", async () => {
  const database = getPrisma()

  const program = await database.program.create({
    data: {
      id: "program-test",
      name: "M.S. Test Computing",
      college: "Test College",
    },
  })

  const course = await database.course.create({
    data: {
      id: "course-test",
      code: "TEST 5000",
      title: "Data Access",
      credits: 3,
    },
  })

  await database.programRequirement.create({
    data: {
      id: "requirement-test",
      programId: program.id,
      courseId: course.id,
      category: "Core",
    },
  })

  await database.student.create({
    data: {
      id: "student-test",

      selectedProgramId: program.id,

      completedCourses: {
        create: { id: "completion-test", courseId: course.id },
      },
    },
  })

  const persistedStudent = await database.student.findUnique({
    where: { id: "student-test" },

    include: {
      selectedProgram: true,
      completedCourses: { include: { course: true } },
    },
  })

  assert.ok(persistedStudent)

  assert.equal(persistedStudent.selectedProgram?.name, "M.S. Test Computing")

  assert.deepEqual(
    persistedStudent.completedCourses.map(
      ({ course: completedCourse }) => completedCourse.code,
    ),

    ["TEST 5000"],
  )

  const requirements = await database.programRequirement.findMany({
    where: { programId: program.id },

    include: { course: true },
  })

  assert.equal(requirements.length, 1)

  assert.equal(requirements[0].category, "Core")

  assert.equal(requirements[0].course.credits, 3)

  await database.$disconnect()
  prisma = new PrismaClient({
    adapter: new PrismaBetterSqlite3({ url: testDatabaseUrl }),
  })

  const reopenedStudent = await getPrisma().student.findUnique({
    where: { id: "student-test" },
    include: {
      selectedProgram: true,
      completedCourses: { include: { course: true } },
    },
  })

  assert.ok(reopenedStudent)
  assert.equal(reopenedStudent.selectedProgram?.name, "M.S. Test Computing")
  assert.deepEqual(
    reopenedStudent.completedCourses.map(({ course: completedCourse }) => completedCourse.code),
    ["TEST 5000"],
  )
})

test("rejects duplicate course completions with the database unique constraint", async () => {
  const database = getPrisma()

  const student = await database.student.create({
    data: { id: "student-duplicate-test" },
  })

  const course = await database.course.create({
    data: {
      id: "course-duplicate-test",
      code: "TEST 5001",
      title: "Duplicate Guard",
      credits: 3,
    },
  })

  await database.completedCourse.create({
    data: {
      id: "completion-first",
      studentId: student.id,
      courseId: course.id,
    },
  })

  await assert.rejects(
    database.completedCourse.create({
      data: {
        id: "completion-duplicate",
        studentId: student.id,
        courseId: course.id,
      },
    }),

    (error: unknown) =>
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002",
  )
})

test("persists comparison admission requirements, prerequisites, source, and credit hours", async () => {
  const database = getPrisma()
  const verifiedAt = new Date("2026-12-06T00:00:00.000Z")

  const program = await database.program.create({
    data: {
      id: "program-comparison-test",
      name: "M.S. Comparison Test",
      college: "Test College",
      creditHours: 30,
      sourceUrl: "https://example.edu/program",
      sourceVerifiedAt: verifiedAt,
      admissionRequirements: {
        create: [{ category: "Academic record", description: "Minimum GPA requirement", sortOrder: 0 }],
      },
      prerequisites: {
        create: [{ description: "Introductory coursework", sortOrder: 0 }],
      },
    },
    include: {
      admissionRequirements: true,
      prerequisites: true,
    },
  })

  assert.equal(program.creditHours, 30)
  assert.equal(program.sourceUrl, "https://example.edu/program")
  assert.equal(program.sourceVerifiedAt?.toISOString(), verifiedAt.toISOString())
  assert.deepEqual(program.admissionRequirements.map(({ description }) => description), ["Minimum GPA requirement"])
  assert.deepEqual(program.prerequisites.map(({ description }) => description), ["Introductory coursework"])
})
