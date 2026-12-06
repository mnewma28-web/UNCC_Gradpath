import "dotenv/config";
import express from "express";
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
const allowedPrograms = [
  "M.S. Computer Science",
  "M.S. Data Science and Business Analytics",
  "M.S. Information Technology",
];
const termKeys = ["fall", "spring", "summer"] as const;
const sessionDurations = { temporary: 7 * 24 * 60 * 60, persistent: 30 * 24 * 60 * 60 };

type TermKey = (typeof termKeys)[number];
type UserPlan = {
  program: string;
  terms: Record<TermKey, string[]>;
  savedCourses: string[];
};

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
    response.status(400).json({ error: "Use a valid @charlotte.edu email address." });
    return;
  }
  if (typeof password !== "string" || password.length < 12 || password.length > 128) {
    response.status(400).json({ error: "Password must be between 12 and 128 characters." });
    return;
  }
  if (typeof rememberMe !== "undefined" && typeof rememberMe !== "boolean") {
    response.status(400).json({ error: "Invalid sign-in preference." });
    return;
  }

  if (await prisma.user.findUnique({ where: { email: normalizedEmail }, select: { id: true } })) {
    response.status(409).json({ error: "An account with this email already exists. Sign in instead." });
    return;
  }

  const passwordHash = await hashPassword(password);
  const token = createSessionToken();
  const duration = rememberMe ? sessionDurations.persistent : sessionDurations.temporary;
  const expiresAt = new Date(Date.now() + duration * 1000);

  try {
    const user = await prisma.$transaction(async (transaction) => {
      const createdUser = await transaction.user.create({
        data: { email: normalizedEmail, passwordHash },
      });
      await transaction.session.create({
        data: { userId: createdUser.id, tokenHash: hashSessionToken(token), expiresAt },
      });
      return createdUser;
    });

    response.setHeader("Set-Cookie", sessionCookie(token, duration, secureCookies));
    response.status(201).json({ user: { email: user.email }, plan: parsePlan(user.planData) });
  } catch (error) {
    if (isUniqueConstraintError(error)) {
      response.status(409).json({ error: "An account with this email already exists. Sign in instead." });
      return;
    }
    throw error;
  }
});

app.post("/api/auth/login", async (request, response) => {
  const { email, password, rememberMe } = request.body ?? {};
  const normalizedEmail = normalizeEmail(email);

  if (!normalizedEmail || !isAllowedEmail(normalizedEmail) || typeof password !== "string" || password.length > 128) {
    response.status(401).json({ error: "Email or password is incorrect." });
    return;
  }
  if (typeof rememberMe !== "undefined" && typeof rememberMe !== "boolean") {
    response.status(400).json({ error: "Invalid sign-in preference." });
    return;
  }

  const user = await prisma.user.findUnique({ where: { email: normalizedEmail } });
  if (!user || !(await verifyPassword(password, user.passwordHash))) {
    response.status(401).json({ error: "Email or password is incorrect." });
    return;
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
  if (!user) {
    response.status(401).json({ error: "Not signed in." });
    return;
  }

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
  if (!user) {
    response.status(401).json({ error: "Sign in to save your plan." });
    return;
  }

  if (!isUserPlan(request.body)) {
    response.status(400).json({ error: "The submitted plan is invalid." });
    return;
  }

  await prisma.user.update({
    where: { id: user.id },
    data: { planData: JSON.stringify(request.body) },
  });
  response.status(200).json({ plan: request.body });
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

async function getSessionUser(request: express.Request) {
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

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isUserPlan(value: unknown): value is UserPlan {
  if (!isRecord(value) || typeof value.program !== "string" || !allowedPrograms.includes(value.program)) return false;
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

function isUniqueConstraintError(error: unknown): boolean {
  return isRecord(error) && error.code === "P2002";
}
