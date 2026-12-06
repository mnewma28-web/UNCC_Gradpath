import "dotenv/config";
import express, { type NextFunction, type Request, type Response } from "express";
import { Prisma } from "./generated/prisma/client.js";
import {
  clearSessionCookie,
  createSessionToken,
  hashPassword,
  hashSessionToken,
  readSessionToken,
  sessionCookie,
  verifyPassword,
} from "./lib/auth.js";
import { prisma } from "./lib/prisma.js";

const app = express();
const port = Number(process.env.API_PORT ?? 3001);
const secureCookies = process.env.NODE_ENV === "production";
const termKeys = ["fall", "spring", "summer"] as const;
const sessionDurations = { temporary: 7 * 24 * 60 * 60, persistent: 30 * 24 * 60 * 60 };

type TermKey = (typeof termKeys)[number];
type UserPlan = {
  program: string;
  terms: Record<TermKey, string[]>;
  savedCourses: string[];
};
const academicTerms = new Set(["Fall 2026", "Spring 2027", "Summer 2027"]);

class ApiError extends Error {
  constructor(
    public readonly status: number,
    message: string,
  ) {
    super(message);
  }
}

app.use(express.json({ limit: "64kb" }));
app.use("/api", (_request, response, next) => {
  response.setHeader("Cache-Control", "no-store");
  next();
});

app.get("/api/health", async (_request, response) => {
  await prisma.$queryRaw`SELECT 1`;
  response.status(200).json({ status: "ok" });
});

app.post("/api/auth/signup", async (request, response) => {
  const { email, password, rememberMe } = request.body ?? {};
  const normalizedEmail = normalizeEmail(email);

  if (!normalizedEmail || !isAllowedEmail(normalizedEmail)) {
    throw new ApiError(400, "Use a valid @charlotte.edu email address.");
  }
  if (typeof password !== "string" || password.length < 12 || password.length > 128) {
    throw new ApiError(400, "Password must be between 12 and 128 characters.");
  }
  validateRememberMe(rememberMe);

  if (await prisma.user.findUnique({ where: { email: normalizedEmail }, select: { id: true } })) {
    throw new ApiError(409, "An account with this email already exists. Sign in instead.");
  }

  const passwordHash = await hashPassword(password);
  const token = createSessionToken();
  const duration = rememberMe ? sessionDurations.persistent : sessionDurations.temporary;
  const expiresAt = new Date(Date.now() + duration * 1000);

  try {
    const user = await prisma.$transaction(async (transaction) => {
      const defaultProgram = await transaction.program.findUnique({
        where: { name: "M.S. Computer Science" },
        select: { id: true },
      });
      const student = await transaction.student.create({
        data: { selectedProgramId: defaultProgram?.id ?? null },
      });
      const createdUser = await transaction.user.create({
        data: { email: normalizedEmail, passwordHash, studentId: student.id },
      });
      await transaction.session.create({
        data: { userId: createdUser.id, tokenHash: hashSessionToken(token), expiresAt },
      });
      return createdUser;
    });

    response.setHeader("Set-Cookie", sessionCookie(token, duration, secureCookies));
    response.status(201).json({ user: { email: user.email }, plan: parsePlan(user.planData) });
  } catch (error) {
    if (isDuplicateRecord(error)) {
      throw new ApiError(409, "An account with this email already exists. Sign in instead.");
    }
    throw error;
  }
});

app.post("/api/auth/login", async (request, response) => {
  const { email, password, rememberMe } = request.body ?? {};
  const normalizedEmail = normalizeEmail(email);

  if (!normalizedEmail || !isAllowedEmail(normalizedEmail) || typeof password !== "string" || password.length > 128) {
    throw new ApiError(401, "Email or password is incorrect.");
  }
  validateRememberMe(rememberMe);

  const user = await prisma.user.findUnique({ where: { email: normalizedEmail } });
  if (!user || !(await verifyPassword(password, user.passwordHash))) {
    throw new ApiError(401, "Email or password is incorrect.");
  }

  const token = createSessionToken();
  const duration = rememberMe ? sessionDurations.persistent : sessionDurations.temporary;
  await prisma.session.create({
    data: {
      userId: user.id,
      tokenHash: hashSessionToken(token),
      expiresAt: new Date(Date.now() + duration * 1000),
    },
  });

  response.setHeader("Set-Cookie", sessionCookie(token, duration, secureCookies));
  response.status(200).json({ user: { email: user.email }, plan: parsePlan(user.planData) });
});

app.get("/api/auth/me", async (request, response) => {
  const user = await getSessionUser(request);
  if (!user) throw new ApiError(401, "Not signed in.");

  response.status(200).json({ user: { email: user.email }, plan: parsePlan(user.planData) });
});

app.post("/api/auth/logout", async (request, response) => {
  const token = readSessionToken(request.headers.cookie);
  if (token) {
    await prisma.session.deleteMany({ where: { tokenHash: hashSessionToken(token) } });
  }

  response.setHeader("Set-Cookie", clearSessionCookie(secureCookies));
  response.status(204).end();
});

app.put("/api/plan", async (request, response) => {
  const user = await getSessionUser(request);
  if (!user) throw new ApiError(401, "Sign in to save your plan.");
  if (!isUserPlan(request.body)) throw new ApiError(400, "The submitted plan is invalid.");
  if (!(await prisma.program.findUnique({ where: { name: request.body.program }, select: { id: true } }))) {
    throw new ApiError(400, "The selected program is no longer available.");
  }

  const student = await getStudentForUser(user);
  const plan = await prisma.$transaction(async (transaction) => {
    const currentStudent = await transaction.student.findUniqueOrThrow({
      where: { id: student.id },
      include: { selectedProgram: true },
    });
    const savedPlan: UserPlan = {
      program: currentStudent.selectedProgram?.name ?? request.body.program,
      terms: {
        fall: [...request.body.terms.fall],
        spring: [...request.body.terms.spring],
        summer: [...request.body.terms.summer],
      },
      savedCourses: [...request.body.savedCourses],
    };
    await transaction.user.update({
      where: { id: user.id },
      data: { planData: JSON.stringify(savedPlan) },
    });
    return savedPlan;
  });
  response.status(200).json({ plan });
});

app.get("/api/programs", async (_request, response) => {
  const programs = await prisma.program.findMany({
    orderBy: { name: "asc" },
  });

  response.json(programs);
});

app.get("/api/programs/:programId/requirements", async (request, response) => {
  const program = await prisma.program.findUnique({
    where: { id: request.params.programId },
    include: {
      requirements: {
        include: { course: true },
        orderBy: [{ category: "asc" }, { course: { code: "asc" } }],
      },
      admissionRequirements: { orderBy: [{ sortOrder: "asc" }, { category: "asc" }] },
      prerequisites: { orderBy: [{ sortOrder: "asc" }, { description: "asc" }] },
    },
  });

  if (!program) throw new ApiError(404, "Program not found");
  response.json(program);
});

app.get("/api/student", async (request, response) => {
  const user = await getSessionUser(request);
  if (!user) throw new ApiError(401, "Not signed in.");
  const student = await getStudentForUser(user);
  response.json(await prisma.student.findUniqueOrThrow({
    where: { id: student.id },
    include: { selectedProgram: true },
  }));
});

app.get("/api/student/academic-history", async (request, response) => {
  const user = await getSessionUser(request);
  if (!user) throw new ApiError(401, "Not signed in.");
  const student = await getStudentForUser(user);
  const [completedCourses, inProgressCourses] = await Promise.all([
    prisma.completedCourse.findMany({
      where: { studentId: student.id },
      include: { course: true },
      orderBy: { completedAt: "desc" },
    }),
    prisma.inProgressCourse.findMany({
      where: { studentId: student.id },
      include: { course: true },
      orderBy: { course: { code: "asc" } },
    }),
  ]);
  response.json({
    completedCourses: completedCourses.map(({ course }) => course),
    inProgressCourses: inProgressCourses.map(({ course, term }) => ({ ...course, term })),
  });
});

app.put("/api/student/program", async (request, response) => {
  const user = await getSessionUser(request);
  if (!user) throw new ApiError(401, "Not signed in.");
  const programId = readStringField(request.body, "programId");
  if (!programId) throw new ApiError(400, "programId is required");

  const program = await prisma.program.findUnique({ where: { id: programId } });
  if (!program) throw new ApiError(404, "Program not found");

  const student = await getStudentForUser(user);
  const selection = await prisma.$transaction(async (transaction) => {
    const currentUser = await transaction.user.findUniqueOrThrow({
      where: { id: user.id },
      select: { planData: true },
    });
    const plan = { ...parsePlan(currentUser.planData), program: program.name };
    const updatedStudent = await transaction.student.update({
      where: { id: student.id },
      data: { selectedProgramId: program.id },
      include: { selectedProgram: true },
    });
    await transaction.user.update({
      where: { id: user.id },
      data: { planData: JSON.stringify(plan) },
    });
    return { student: updatedStudent, plan };
  });
  response.json({ ...selection.student, plan: selection.plan });
});

app.post("/api/student/in-progress-courses", async (request, response) => {
  const user = await getSessionUser(request);
  if (!user) throw new ApiError(401, "Not signed in.");
  const courseId = readStringField(request.body, "courseId");
  const term = readStringField(request.body, "term");
  if (!courseId) throw new ApiError(400, "courseId is required");
  if (term && !academicTerms.has(term)) throw new ApiError(400, "Invalid course term");

  const course = await prisma.course.findUnique({ where: { id: courseId } });
  if (!course) throw new ApiError(404, "Course not found");

  const student = await getStudentForUser(user);
  const inProgressCourse = await prisma.$transaction(async (transaction) => {
    const completed = await transaction.completedCourse.findUnique({
      where: { studentId_courseId: { studentId: student.id, courseId: course.id } },
    });
    if (completed) throw new ApiError(409, "A completed course cannot be marked in progress");

    return transaction.inProgressCourse.upsert({
      where: { studentId_courseId: { studentId: student.id, courseId: course.id } },
      update: { term },
      create: { studentId: student.id, courseId: course.id, term },
      include: { course: true },
    });
  });
  response.status(200).json(inProgressCourse);
});

app.delete("/api/student/in-progress-courses/:courseId", async (request, response) => {
  const user = await getSessionUser(request);
  if (!user) throw new ApiError(401, "Not signed in.");
  const course = await prisma.course.findUnique({ where: { id: request.params.courseId } });
  if (!course) throw new ApiError(404, "Course not found");
  const student = await getStudentForUser(user);
  const result = await prisma.inProgressCourse.deleteMany({
    where: { studentId: student.id, courseId: course.id },
  });
  if (result.count === 0) throw new ApiError(404, "In-progress course not found");
  response.json({ removed: true, courseId: course.id });
});

app.post("/api/student/completed-courses", async (request, response) => {
  const user = await getSessionUser(request);
  if (!user) throw new ApiError(401, "Not signed in.");
  const courseId = readStringField(request.body, "courseId");
  if (!courseId) throw new ApiError(400, "courseId is required");

  const course = await prisma.course.findUnique({ where: { id: courseId } });
  if (!course) throw new ApiError(404, "Course not found");

  const student = await getStudentForUser(user);
  const existingCompletion = await prisma.completedCourse.findUnique({
    where: { studentId_courseId: { studentId: student.id, courseId: course.id } },
  });
  if (existingCompletion) throw new ApiError(409, "Course is already completed");

  try {
    const completedCourse = await prisma.$transaction(async (transaction) => {
      await transaction.inProgressCourse.deleteMany({
        where: { studentId: student.id, courseId: course.id },
      });
      return transaction.completedCourse.create({
        data: { studentId: student.id, courseId: course.id },
        include: { course: true },
      });
    });
    response.status(201).json(completedCourse);
  } catch (error) {
    if (isDuplicateRecord(error)) throw new ApiError(409, "Course is already completed");
    throw error;
  }
});

app.delete("/api/student/completed-courses/:courseId", async (request, response) => {
  const user = await getSessionUser(request);
  if (!user) throw new ApiError(401, "Not signed in.");
  const course = await prisma.course.findUnique({ where: { id: request.params.courseId } });
  if (!course) throw new ApiError(404, "Course not found");

  const student = await getStudentForUser(user);
  const result = await prisma.completedCourse.deleteMany({
    where: { studentId: student.id, courseId: course.id },
  });
  if (result.count === 0) throw new ApiError(404, "Completed course not found");

  await prisma.inProgressCourse.deleteMany({
    where: { studentId: student.id, courseId: course.id },
  });
  response.json({ removed: true, courseId: course.id });
});

app.get("/api/student/progress", async (request, response) => {
  const user = await getSessionUser(request);
  if (!user) throw new ApiError(401, "Not signed in.");
  const student = await getStudentForUser(user);
  if (!student.selectedProgramId) throw new ApiError(400, "No program selected");

  const [program, completedRecords, inProgressRecords] = await Promise.all([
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
    prisma.inProgressCourse.findMany({
      where: { studentId: student.id },
      select: { courseId: true, term: true },
    }),
  ]);
  if (!program) throw new ApiError(404, "Program not found");

  const completedIds = new Set(completedRecords.map(({ courseId }) => courseId));
  const inProgressByCourseId = new Map(inProgressRecords.map(({ courseId, term }) => [courseId, term]));
  const inProgressIds = new Set(inProgressByCourseId.keys());
  const courses = program.requirements.map(({ category, course }) => ({ ...course, category }));
  const completedCourses = courses.filter(({ id }) => completedIds.has(id));
  const inProgressCourses = courses
    .filter(({ id }) => inProgressIds.has(id) && !completedIds.has(id))
    .map((course) => ({ ...course, term: inProgressByCourseId.get(course.id) ?? null }));
  const remainingCourses = courses.filter(({ id }) => !completedIds.has(id) && !inProgressIds.has(id));
  const creditsRequired = program.creditHours ?? courses.reduce((total, course) => total + course.credits, 0);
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
    inProgressCourses,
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

function normalizeEmail(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const email = value.trim().toLowerCase();
  return email.length <= 254 && /^[^\s@]+@[^\s@]+$/.test(email) ? email : null;
}

function isAllowedEmail(email: string): boolean {
  return /^[^\s@]+@charlotte\.edu$/.test(email);
}

function validateRememberMe(value: unknown): asserts value is boolean | undefined {
  if (typeof value !== "undefined" && typeof value !== "boolean") {
    throw new ApiError(400, "Invalid sign-in preference.");
  }
}

async function getSessionUser(request: Request) {
  const token = readSessionToken(request.headers.cookie);
  if (!token) return null;

  const session = await prisma.session.findUnique({
    where: { tokenHash: hashSessionToken(token) },
    include: { user: true },
  });
  if (!session) return null;
  if (session.expiresAt.getTime() <= Date.now()) {
    await prisma.session.delete({ where: { id: session.id } });
    return null;
  }
  return session.user;
}

async function getStudentForUser(user: { id: string; studentId: string | null }) {
  if (user.studentId) {
    const student = await prisma.student.findUnique({ where: { id: user.studentId } });
    if (student) return student;
  }

  return prisma.$transaction(async (transaction) => {
    const student = await transaction.student.create({});
    await transaction.user.update({
      where: { id: user.id },
      data: { studentId: student.id },
    });
    return student;
  });
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function readStringField(body: unknown, field: string): string | null {
  if (!isRecord(body)) return null;
  const value = body[field];
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

function isUserPlan(value: unknown): value is UserPlan {
  if (!isRecord(value) || typeof value.program !== "string" || value.program.trim().length === 0 || value.program.length > 200) return false;
  if (!Array.isArray(value.savedCourses) || !isRecord(value.terms)) return false;
  const terms = value.terms;
  if (!termKeys.every((term) => Array.isArray(terms[term]) && terms[term].every(isCourseCode))) return false;

  const allPlannedCourses = termKeys.flatMap((term) => terms[term] as string[]);
  return (
    value.savedCourses.length <= 200 &&
    value.savedCourses.every(isCourseCode) &&
    new Set(value.savedCourses).size === value.savedCourses.length &&
    allPlannedCourses.length <= 200 &&
    new Set(allPlannedCourses).size === allPlannedCourses.length
  );
}

function isCourseCode(value: unknown): value is string {
  return typeof value === "string" && /^[A-Z]{2,6} \d{4}$/.test(value);
}

function parsePlan(planData: string): UserPlan {
  const plan: unknown = JSON.parse(planData);
  if (!isUserPlan(plan)) throw new Error("Stored user plan is invalid.");
  return plan;
}

function isDuplicateRecord(error: unknown): boolean {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002";
}
