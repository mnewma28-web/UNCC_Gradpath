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

  await database.user.deleteMany()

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

test("preserves completed courses, in-progress courses, and the saved plan when switching programs", async () => {
  const database = getPrisma()

  const program = await database.program.create({
    data: {
      id: "program-test",
      name: "M.S. Computer Science",
      college: "Test College",
    },
  })

  const nextProgram = await database.program.create({
    data: {
      id: "program-next-test",
      name: "M.S. Data Science and Business Analytics",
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

  const planData = JSON.stringify({
    program: program.name,
    terms: { fall: [], spring: ["TEST 5003"], summer: [] },
    savedCourses: ["TEST 5003"],
  })
  await database.user.create({
    data: {
      id: "user-test",
      email: "student@charlotte.edu",
      passwordHash: "test-password-hash",
      studentId: "student-test",
      planData,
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

  assert.equal(persistedStudent.selectedProgram?.name, "M.S. Computer Science")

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

  const inProgressCourse = await database.course.create({
    data: {
      id: "course-in-progress-test",
      code: "TEST 5002",
      title: "Current Semester",
      credits: 3,
    },
  })

  await database.student.update({
    where: { id: "student-test" },
    data: {
      inProgressCourses: {
        create: { id: "in-progress-test", courseId: inProgressCourse.id, term: "Spring 2027" },
      },
    },
  })

  await database.user.update({
    where: { id: "user-test" },
    data: {
      planData: JSON.stringify({
        ...JSON.parse(planData),
        program: nextProgram.name,
      }),
    },
  })

  await database.student.update({
    where: { id: "student-test" },
    data: { selectedProgramId: nextProgram.id },
  })

  await database.$disconnect()
  prisma = new PrismaClient({
    adapter: new PrismaBetterSqlite3({ url: testDatabaseUrl }),
  })

  const reopenedStudent = await getPrisma().student.findUnique({
    where: { id: "student-test" },
    include: {
      selectedProgram: true,
      completedCourses: { include: { course: true } },
      inProgressCourses: { include: { course: true } },
    },
  })

  assert.ok(reopenedStudent)
  assert.equal(reopenedStudent.selectedProgram?.name, "M.S. Data Science and Business Analytics")
  assert.deepEqual(
    reopenedStudent.completedCourses.map(({ course: completedCourse }) => completedCourse.code),
    ["TEST 5000"],
  )
  assert.deepEqual(
    reopenedStudent.inProgressCourses.map(({ course: currentCourse, term }) => [currentCourse.code, term]),
    [["TEST 5002", "Spring 2027"]],
  )
  const reopenedUser = await getPrisma().user.findUnique({ where: { id: "user-test" } })
  assert.ok(reopenedUser)
  const reopenedPlan = JSON.parse(reopenedUser.planData) as {
    program: string;
    terms: { fall: string[]; spring: string[]; summer: string[] };
    savedCourses: string[];
  }
  assert.equal(reopenedPlan.program, nextProgram.name)
  assert.deepEqual(reopenedPlan.terms.spring, ["TEST 5003"])
  assert.deepEqual(reopenedPlan.savedCourses, ["TEST 5003"])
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
