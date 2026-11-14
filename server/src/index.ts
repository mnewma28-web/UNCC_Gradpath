import "dotenv/config";
import express, { type NextFunction, type Request, type Response } from "express";
import { Prisma } from "./generated/prisma/client.js";
import { prisma } from "./lib/prisma.js";

const app = express();
const port = Number(process.env.API_PORT ?? 3001);
const DEFAULT_STUDENT_ID = "default-student";

class ApiError extends Error {
  constructor(
    public readonly status: number,
    message: string,
  ) {
    super(message);
  }
}

app.use(express.json());

function readStringField(body: unknown, field: string): string | null {
  if (typeof body !== "object" || body === null || Array.isArray(body)) return null;
  const value = (body as Record<string, unknown>)[field];
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

async function getDefaultStudent() {
  return prisma.student.upsert({
    where: { id: DEFAULT_STUDENT_ID },
    update: {},
    create: { id: DEFAULT_STUDENT_ID },
    include: { selectedProgram: true },
  });
}

function isDuplicateRecord(error: unknown): boolean {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002";
}

app.get("/api/health", async (_request, response) => {
  await prisma.$queryRaw`SELECT 1`;
  response.status(200).json({ status: "ok" });
});

app.get("/api/programs", async (_request, response) => {
  const programs = await prisma.program.findMany({
    orderBy: { name: "asc" },
    include: { requirements: { include: { course: { select: { credits: true } } } } },
  });

  response.json(programs.map(({ requirements, ...program }) => ({
    ...program,
    creditsRequired: requirements.reduce((total, requirement) => total + requirement.course.credits, 0),
  })));
});

app.get("/api/programs/:programId/requirements", async (request, response) => {
  const program = await prisma.program.findUnique({
    where: { id: request.params.programId },
    include: {
      requirements: {
        include: { course: true },
        orderBy: [{ category: "asc" }, { course: { code: "asc" } }],
      },
    },
  });

  if (!program) throw new ApiError(404, "Program not found");
  response.json(program);
});

app.get("/api/student", async (_request, response) => {
  response.json(await getDefaultStudent());
});

app.put("/api/student/program", async (request, response) => {
  const programId = readStringField(request.body, "programId");
  if (!programId) throw new ApiError(400, "programId is required");

  const program = await prisma.program.findUnique({ where: { id: programId } });
  if (!program) throw new ApiError(404, "Program not found");

  const student = await getDefaultStudent();
  const updatedStudent = await prisma.student.update({
    where: { id: student.id },
    data: { selectedProgramId: program.id },
    include: { selectedProgram: true },
  });
  response.json(updatedStudent);
});

app.post("/api/student/completed-courses", async (request, response) => {
  const courseId = readStringField(request.body, "courseId");
  if (!courseId) throw new ApiError(400, "courseId is required");

  const course = await prisma.course.findUnique({ where: { id: courseId } });
  if (!course) throw new ApiError(404, "Course not found");

  const student = await getDefaultStudent();
  const existingCompletion = await prisma.completedCourse.findUnique({
    where: { studentId_courseId: { studentId: student.id, courseId: course.id } },
  });
  if (existingCompletion) throw new ApiError(409, "Course is already completed");

  try {
    const completedCourse = await prisma.completedCourse.create({
      data: { studentId: student.id, courseId: course.id },
      include: { course: true },
    });
    response.status(201).json(completedCourse);
  } catch (error) {
    if (isDuplicateRecord(error)) throw new ApiError(409, "Course is already completed");
    throw error;
  }
});

app.delete("/api/student/completed-courses/:courseId", async (request, response) => {
  const { courseId } = request.params;
  const course = await prisma.course.findUnique({ where: { id: courseId } });
  if (!course) throw new ApiError(404, "Course not found");

  const student = await getDefaultStudent();
  const result = await prisma.completedCourse.deleteMany({
    where: { studentId: student.id, courseId: course.id },
  });
  if (result.count === 0) throw new ApiError(404, "Completed course not found");

  response.json({ removed: true, courseId: course.id });
});

app.get("/api/student/progress", async (_request, response) => {
  const student = await getDefaultStudent();
  if (!student.selectedProgramId) throw new ApiError(400, "No program selected");

  const [program, completedRecords] = await Promise.all([
    prisma.program.findUnique({
      where: { id: student.selectedProgramId },
      include: {
        requirements: {
          include: { course: true },
          orderBy: [{ category: "asc" }, { course: { code: "asc" } }],
        },
      },
    }),
    prisma.completedCourse.findMany({
      where: { studentId: student.id },
      select: { courseId: true },
    }),
  ]);
  if (!program) throw new ApiError(404, "Program not found");

  const completedIds = new Set(completedRecords.map(({ courseId }) => courseId));
  const courses = program.requirements.map(({ category, course }) => ({ ...course, category }));
  const completedCourses = courses.filter(({ id }) => completedIds.has(id));
  const remainingCourses = courses.filter(({ id }) => !completedIds.has(id));
  const creditsRequired = courses.reduce((total, course) => total + course.credits, 0);
  const creditsCompleted = completedCourses.reduce((total, course) => total + course.credits, 0);
  const percentComplete = creditsRequired === 0
    ? 0
    : Math.round((creditsCompleted / creditsRequired) * 100);

  response.json({
    program: { id: program.id, name: program.name, college: program.college },
    creditsCompleted,
    creditsRequired,
    percentComplete,
    completedCourses,
    remainingCourses,
  });
});

app.use((_request, response) => {
  response.status(404).json({ error: "Not found" });
});

app.use((error: unknown, _request: Request, response: Response, next: NextFunction) => {
  if (response.headersSent) {
    next(error);
    return;
  }

  if (error instanceof ApiError) {
    response.status(error.status).json({ error: error.message });
    return;
  }

  if (typeof error === "object" && error !== null && "status" in error && error.status === 400) {
    response.status(400).json({ error: "Invalid request body" });
    return;
  }

  console.error("API request failed", error);
  response.status(500).json({ error: "Internal server error" });
});

app.listen(port, () => {
  console.log(`API server listening on http://localhost:${port}`);
});
