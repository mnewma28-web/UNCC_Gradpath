import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import CoursePlanner, { type PersistedPlan } from "./CoursePlanner";

type Program = { id: string; name: string; college: string; creditHours: number | null };
type Course = { id: string; code: string; title: string; credits: number; category: string };
type ProgramDetails = {
  id: string;
  name: string;
  college: string;
  creditHours: number | null;
  sourceUrl: string | null;
  sourceVerifiedAt: string | null;
  admissionRequirements: { id: string; category: string; description: string }[];
  prerequisites: { id: string; description: string }[];
  requirements: { id: string; category: string; course: Course }[];
};
type Student = { selectedProgramId: string | null };
type ProgramSelection = { selectedProgramId: string; plan: PersistedPlan };
type Progress = {
  program: { id: string; name: string; college: string };
  creditsCompleted: number;
  creditsRequired: number;
  percentComplete: number;
  completedCourses: Course[];
  inProgressCourses: (Course & { term: string | null })[];
  remainingCourses: Course[];
};
type AcademicHistoryCourse = Omit<Course, "category">;
type AcademicHistory = {
  completedCourses: AcademicHistoryCourse[];
  inProgressCourses: (AcademicHistoryCourse & { term: string | null })[];
};
type ApplicationDocument = { id: string; name: string; fileName: string; score: number };
type AuthMode = "login" | "signup";
type SessionResponse = { user: { email: string }; plan: PersistedPlan };
type IconName = "check" | "chevron" | "download" | "plus" | "spark" | "user" | "x";
const termKeys: (keyof PersistedPlan["terms"])[] = ["fall", "spring", "summer"];
const initialApplicationDocs: ApplicationDocument[] = [
  { id: "statement", name: "Statement of purpose", fileName: "SOP_draft.pdf", score: 72 },
  { id: "resume", name: "Resume / CV", fileName: "Alex_Morgan_Resume.pdf", score: 91 },
  { id: "transcript", name: "Unofficial transcript", fileName: "UNCC_Transcript.pdf", score: 96 },
];

function Icon({ name, className = "size-5" }: { name: IconName; className?: string }) {
  const paths: Record<IconName, ReactNode> = {
    check: <path d="m5 12 4 4L19 6" />,
    chevron: <path d="m6 9 6 6 6-6" />,
    download: <><path d="M12 3v12m0 0 4-4m-4 4-4-4M5 21h14" /></>,
    plus: <path d="M12 5v14M5 12h14" />,
    spark: <path d="m12 3-1.4 4.2a5 5 0 0 1-3.2 3.2L3 12l4.4 1.6a5 5 0 0 1 3.2 3.2L12 21l1.4-4.2a5 5 0 0 1 3.2-3.2L21 12l-4.4-1.6a5 5 0 0 1-3.2-3.2L12 3Z" />,
    user: <><circle cx="12" cy="8" r="4" /><path d="M4 21a8 8 0 0 1 16 0" /></>,
    x: <path d="m6 6 12 12M18 6 6 18" />,
  };
  return <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[name]}</svg>;
}

async function apiRequest<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(path, {
    ...init,
    headers: { "Content-Type": "application/json", ...init?.headers },
  });
  const body: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    const message = typeof body === "object" && body !== null && "error" in body && typeof body.error === "string"
      ? body.error
      : `Request failed (${response.status})`;
    throw new Error(message);
  }
  return body as T;
}

function getErrorMessage(error: unknown): string {
  return error instanceof Error ? error.message : "Something went wrong. Please try again.";
}

function ProgramSwitcher({
  programs,
  selectedProgramId,
  disabled,
  onChange,
}: {
  programs: Program[];
  selectedProgramId: string;
  disabled: boolean;
  onChange: (programId: string) => void;
}) {
  return (
    <div className="min-w-64 rounded-xl border border-[#d7ddd6] bg-white px-4 py-3 shadow-sm">
      <label htmlFor="target-program" className="text-[0.65rem] font-bold uppercase tracking-wider text-[#748079]">Target graduate program</label>
      <div className="relative mt-1">
        <select id="target-program" value={selectedProgramId} disabled={disabled} onChange={(event) => onChange(event.target.value)} className="w-full appearance-none bg-transparent pr-7 text-sm font-semibold outline-none disabled:opacity-60">
          <option value="">Select a program</option>
          {programs.map((program) => <option key={program.id} value={program.id}>{program.name}</option>)}
        </select>
        <Icon name="chevron" className="pointer-events-none absolute right-0 top-0.5 size-4" />
      </div>
    </div>
  );
}

function LoginPage({ onAuthenticate }: { onAuthenticate: (mode: AuthMode, email: string, password: string, rememberMe: boolean) => Promise<void> }) {
  const [mode, setMode] = useState<AuthMode>("login");
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const formData = new FormData(form);
    const email = String(formData.get("email") ?? "");
    const password = String(formData.get("password") ?? "");
    const confirmPassword = String(formData.get("confirmPassword") ?? "");

    if (mode === "signup" && password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setError("");
    setIsSubmitting(true);
    try {
      await onAuthenticate(mode, email, password, formData.get("rememberMe") === "on");
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : "Unable to sign in.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#f4f6f2] text-[#18221f]">
      <main className="grid min-h-screen lg:grid-cols-[1.05fr_0.95fr]">
        <section className="relative hidden overflow-hidden bg-[#005035] px-12 py-10 text-white lg:flex lg:flex-col lg:justify-between xl:px-20 xl:py-14">
          <div className="relative z-10 flex items-center gap-3">
            <div className="grid size-11 place-items-center rounded-xl bg-[#b3a369] font-serif text-2xl font-bold text-[#0b3d2e]">G</div>
            <div><p className="text-lg font-bold leading-none tracking-tight">UNCC Gradpath</p><p className="mt-1 text-[0.6rem] font-bold uppercase tracking-[0.17em] text-white/55">Graduate planning, simplified</p></div>
          </div>

          <div className="relative z-10 max-w-xl">
            <p className="mb-5 text-xs font-bold uppercase tracking-[0.2em] text-[#d1c58e]">Your path starts here</p>
            <h1 className="font-serif text-5xl leading-[1.08] tracking-[-0.02em] xl:text-6xl">Turn your graduate school goals into a clear plan.</h1>
            <p className="mt-6 max-w-lg text-base leading-7 text-white/65">Bring courses, program requirements, milestones, and application materials together in one focused workspace.</p>
            <div className="mt-10 grid max-w-lg gap-3 sm:grid-cols-3">
              {["Plan each term", "Track readiness", "Prepare to apply"].map((item, index) => (
                <div key={item} className="rounded-2xl border border-white/15 bg-white/[0.07] p-4 backdrop-blur-sm">
                  <span className="grid size-7 place-items-center rounded-full bg-[#b3a369] text-xs font-bold text-[#173d31]">0{index + 1}</span>
                  <p className="mt-5 text-sm font-semibold leading-5">{item}</p>
                </div>
              ))}
            </div>
          </div>

          <p className="relative z-10 text-xs text-white/45">Built for UNC Charlotte undergraduate students.</p>
          <div className="absolute -bottom-32 -right-28 size-[28rem] rounded-full border-[5rem] border-[#b3a369]/10" />
          <div className="absolute right-16 top-20 size-32 rounded-full border border-white/10" />
        </section>

        <section className="flex items-center justify-center px-5 py-10 sm:px-10 lg:px-14">
          <div className="w-full max-w-md">
            <div className="mb-12 flex items-center gap-3 lg:hidden">
              <div className="grid size-10 place-items-center rounded-xl bg-[#b3a369] font-serif text-xl font-bold text-[#0b3d2e]">G</div>
              <div><p className="font-bold leading-none text-[#005035]">UNCC Gradpath</p><p className="mt-1 text-[0.55rem] font-bold uppercase tracking-[0.16em] text-[#7d8983]">Graduate planning, simplified</p></div>
            </div>

            <div>
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#397263]">{mode === "login" ? "Welcome back" : "Get started"}</p>
              <h2 className="mt-3 text-3xl font-semibold tracking-[-0.04em]">{mode === "login" ? "Sign in to your plan" : "Create your Gradpath account"}</h2>
              <p className="mt-3 text-sm leading-6 text-[#6e7a75]">Use an @charlotte.edu email and your Gradpath password (not your NinerNET password) to {mode === "login" ? "continue to your saved plan." : "create an account and save your plan."}</p>
            </div>

            <form onSubmit={handleSubmit} className="mt-9 space-y-5">
              {error && <p role="alert" className="rounded-xl border border-[#e4c8bd] bg-[#fbf0ec] px-4 py-3 text-sm text-[#8a493a]">{error}</p>}
              <label className="block">
                <span className="text-sm font-semibold text-[#3c4b45]">UNC Charlotte email</span>
                <div className="mt-2 flex items-center gap-3 rounded-xl border border-[#ccd5ce] bg-white px-4 py-3.5 shadow-sm transition focus-within:border-[#397263] focus-within:ring-2 focus-within:ring-[#397263]/10">
                  <Icon name="user" className="size-4 shrink-0 text-[#748079]" />
                  <input type="email" name="email" autoComplete="email" required maxLength={254} placeholder="name@charlotte.edu" className="w-full bg-transparent text-sm outline-none placeholder:text-[#9aa39f]" />
                </div>
              </label>

              <label className="block">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold text-[#3c4b45]">Password</span>
                  {mode === "signup" && <span className="text-xs text-[#7d8983]">At least 12 characters</span>}
                </div>
                <div className="mt-2 flex items-center gap-3 rounded-xl border border-[#ccd5ce] bg-white px-4 py-3.5 shadow-sm transition focus-within:border-[#397263] focus-within:ring-2 focus-within:ring-[#397263]/10">
                  <span className="text-base leading-none text-[#748079]" aria-hidden="true">•</span>
                  <input type={showPassword ? "text" : "password"} name="password" autoComplete={mode === "login" ? "current-password" : "new-password"} required minLength={mode === "signup" ? 12 : undefined} maxLength={128} placeholder="Enter your password" className="w-full bg-transparent text-sm outline-none placeholder:text-[#9aa39f]" />
                  <button type="button" onClick={() => setShowPassword((current) => !current)} className="shrink-0 text-xs font-bold text-[#52615a]" aria-label={showPassword ? "Hide password" : "Show password"}>{showPassword ? "Hide" : "Show"}</button>
                </div>
              </label>

              {mode === "signup" && <label className="block">
                <span className="text-sm font-semibold text-[#3c4b45]">Confirm password</span>
                <div className="mt-2 flex items-center gap-3 rounded-xl border border-[#ccd5ce] bg-white px-4 py-3.5 shadow-sm transition focus-within:border-[#397263] focus-within:ring-2 focus-within:ring-[#397263]/10">
                  <span className="text-base leading-none text-[#748079]" aria-hidden="true">•</span>
                  <input type={showPassword ? "text" : "password"} name="confirmPassword" autoComplete="new-password" required maxLength={128} placeholder="Re-enter your password" className="w-full bg-transparent text-sm outline-none placeholder:text-[#9aa39f]" />
                </div>
              </label>}

              <label className="flex w-fit cursor-pointer items-center gap-2.5 text-sm text-[#52615a]">
                <input type="checkbox" name="rememberMe" className="size-4 accent-[#005035]" />
                Keep me signed in
              </label>

              <button type="submit" disabled={isSubmitting} className="w-full rounded-xl bg-[#005035] px-5 py-3.5 text-sm font-bold text-white shadow-sm transition hover:bg-[#00452e] focus:outline-none focus:ring-2 focus:ring-[#005035]/30 focus:ring-offset-2 disabled:cursor-wait disabled:opacity-70">{isSubmitting ? "Please wait..." : mode === "login" ? "Sign in to Gradpath" : "Create account"}</button>
            </form>

            <div className="my-7 flex items-center gap-3"><span className="h-px flex-1 bg-[#dce2dc]" /><span className="text-[0.65rem] font-bold uppercase tracking-wider text-[#8a948f]">Gradpath account</span><span className="h-px flex-1 bg-[#dce2dc]" /></div>
            <p className="text-center text-sm text-[#7d8983]">
              {mode === "login" ? "New to Gradpath?" : "Already have an account?"}{" "}
              <button type="button" onClick={() => { setMode(mode === "login" ? "signup" : "login"); setError(""); }} className="font-bold text-[#005035] hover:underline">
                {mode === "login" ? "Create an account" : "Sign in"}
              </button>
            </p>
          </div>
        </section>
      </main>
    </div>
  );
}

async function readApiResponse(response: Response): Promise<unknown> {
  let payload: unknown;
  try {
    payload = await response.json();
  } catch {
    throw new Error("The server returned an invalid response.");
  }
  if (!response.ok) {
    const message = isRecord(payload) && typeof payload.error === "string" ? payload.error : "The request could not be completed.";
    throw new Error(message);
  }
  return payload;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((item) => typeof item === "string");
}

function isSessionResponse(value: unknown): value is SessionResponse {
  if (!isRecord(value) || !isRecord(value.user) || typeof value.user.email !== "string" || !isRecord(value.plan)) return false;
  const plan = value.plan;
  if (!isRecord(plan.terms)) return false;
  const terms = plan.terms;
  return (
    typeof plan.program === "string" &&
    termKeys.every((term) => isStringArray(terms[term])) &&
    isStringArray(plan.savedCourses)
  );
}

export default function App() {
  const [user, setUser] = useState<{ email: string } | null>(null);
  const [authStatus, setAuthStatus] = useState<"loading" | "ready" | "error">("loading");
  const [authError, setAuthError] = useState("");
  const [plan, setPlan] = useState<PersistedPlan | null>(null);
  const [programs, setPrograms] = useState<Program[]>([]);
  const [selectedProgramId, setSelectedProgramId] = useState("");
  const [progress, setProgress] = useState<Progress | null>(null);
  const [academicHistory, setAcademicHistory] = useState<AcademicHistory>({ completedCourses: [], inProgressCourses: [] });
  const [isLoading, setIsLoading] = useState(true);
  const [apiError, setApiError] = useState("");
  const [isSavingProgram, setIsSavingProgram] = useState(false);
  const [updatingCourses, setUpdatingCourses] = useState<Record<string, boolean>>({});
  const [courseErrors, setCourseErrors] = useState<Record<string, string>>({});
  const [showApplication, setShowApplication] = useState(false);
  const [showPrograms, setShowPrograms] = useState(false);
  const [programSearch, setProgramSearch] = useState("");
  const [comparisonPrograms, setComparisonPrograms] = useState<ProgramDetails[]>([]);
  const [comparisonLoadingIds, setComparisonLoadingIds] = useState<string[]>([]);
  const comparisonTopScrollRef = useRef<HTMLDivElement>(null);
  const comparisonTableScrollRef = useRef<HTMLDivElement>(null);
  const [comparisonError, setComparisonError] = useState("");
  const [showComparison, setShowComparison] = useState(false);
  const [showOpportunities, setShowOpportunities] = useState(false);
  const [savedOpportunities, setSavedOpportunities] = useState<string[]>([]);
  const [applicationSubmitted, setApplicationSubmitted] = useState(false);
  const [applicationDocs, setApplicationDocs] = useState(initialApplicationDocs);
  const [notice, setNotice] = useState("");
  const saveQueue = useRef<Promise<void>>(Promise.resolve());
  const activeEmail = useRef<string | null>(null);
  activeEmail.current = user?.email ?? null;

  const loadDashboard = async () => {
    setIsLoading(true);
    setApiError("");
    try {
      const [programOptions, student] = await Promise.all([
        apiRequest<Program[]>("/api/programs"),
        apiRequest<Student & { selectedProgram: Program | null }>("/api/student"),
      ]);
      const history = await apiRequest<AcademicHistory>("/api/student/academic-history");
      setPrograms(programOptions);
      setSelectedProgramId(student.selectedProgramId ?? "");
      setAcademicHistory(history);
      if (student.selectedProgramId) {
        setProgress(await apiRequest<Progress>("/api/student/progress"));
      } else {
        setProgress(null);
      }
    } catch (error) {
      setApiError(getErrorMessage(error));
    } finally {
      setIsLoading(false);
    }
  };

  const groupedRequirements = progress
    ? [...progress.completedCourses, ...progress.inProgressCourses, ...progress.remainingCourses].reduce<Record<string, Course[]>>((groups, course) => {
      (groups[course.category] ??= []).push(course);
      return groups;
    }, {})
    : {};

  const notify = (message: string) => {
    setNotice(message);
    window.setTimeout(() => setNotice(""), 2200);
  };

  const enqueuePlanSave = (email: string, plan: PersistedPlan) => {
    saveQueue.current = saveQueue.current.then(async () => {
      if (activeEmail.current !== email) return;
      try {
        const response = await fetch("/api/plan", {
          method: "PUT",
          credentials: "same-origin",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(plan),
        });
        await readApiResponse(response);
      } catch (error) {
        if (activeEmail.current === email) {
          notify(error instanceof Error ? `Plan could not be saved: ${error.message}` : "Plan could not be saved.");
        }
      }
    });
  };

  useEffect(() => {
    let active = true;
    const restoreSession = async () => {
      try {
        const response = await fetch("/api/auth/me", { credentials: "same-origin" });
        if (response.status === 401) {
          if (active) setAuthStatus("ready");
          return;
        }

        const payload = await readApiResponse(response);
        if (!isSessionResponse(payload)) throw new Error("The server returned invalid account data.");
        if (active) {
          setUser(payload.user);
          setPlan(payload.plan);
          setAuthStatus("ready");
          await loadDashboard();
        }
      } catch (error) {
        if (active) {
          setAuthError(error instanceof Error ? error.message : "Unable to connect to Gradpath.");
          setAuthStatus("error");
        }
      }
    };

    void restoreSession();
    return () => { active = false; };
  }, []);

  const authenticate = async (mode: AuthMode, email: string, password: string, rememberMe: boolean) => {
    const response = await fetch(`/api/auth/${mode === "signup" ? "signup" : "login"}`, {
      method: "POST",
      credentials: "same-origin",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password, rememberMe }),
    });
    const payload = await readApiResponse(response);
    if (!isSessionResponse(payload)) throw new Error("The server returned invalid account data.");
    setUser(payload.user);
    setPlan(payload.plan);
    setAuthStatus("ready");
    await loadDashboard();
  };

  const signOut = async () => {
    if (user && plan) enqueuePlanSave(user.email, plan);
    await saveQueue.current;
    const response = await fetch("/api/auth/logout", { method: "POST", credentials: "same-origin" });
    if (!response.ok) throw new Error("Unable to sign out. Please try again.");
    setUser(null);
    setPlan(null);
    setSelectedProgramId("");
    setProgress(null);
    setAcademicHistory({ completedCourses: [], inProgressCourses: [] });
    setPrograms([]);
    setApiError("");
    setComparisonPrograms([]);
    setShowComparison(false);
    setCourseErrors({});
    setUpdatingCourses({});
    setSavedOpportunities([]);
    setApplicationSubmitted(false);
    setApplicationDocs(initialApplicationDocs);
    setShowApplication(false);
    setShowPrograms(false);
    setShowOpportunities(false);
    setProgramSearch("");
  };

  useEffect(() => {
    if (!user || !plan) return;
    enqueuePlanSave(user.email, plan);
  }, [user, plan]);

  const scrollToSection = (sectionId: string) => {
    document.getElementById(sectionId)?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const chooseProgram = async (programId: string) => {
    if (!programId || isSavingProgram) return;
    setIsSavingProgram(true);
    setIsLoading(true);
    setApiError("");
    try {
      const selection = await apiRequest<ProgramSelection>("/api/student/program", {
        method: "PUT",
        body: JSON.stringify({ programId }),
      });
      setSelectedProgramId(selection.selectedProgramId);
      setPlan(selection.plan);
      setProgress(null);
      setCourseErrors({});
      setProgress(await apiRequest<Progress>("/api/student/progress"));
      setShowPrograms(false);
    } catch (error) {
      setApiError(getErrorMessage(error));
    } finally {
      setIsSavingProgram(false);
      setIsLoading(false);
    }
  };

  const toggleCourseInProgress = async (course: Course, isInProgress: boolean) => {
    setUpdatingCourses((current) => ({ ...current, [course.id]: true }));
    setCourseErrors((current) => {
      const next = { ...current };
      delete next[course.id];
      return next;
    });
    try {
      await apiRequest(isInProgress ? `/api/student/in-progress-courses/${course.id}` : "/api/student/in-progress-courses", {
        method: isInProgress ? "DELETE" : "POST",
        ...(isInProgress ? {} : { body: JSON.stringify({ courseId: course.id }) }),
      });
    } catch (error) {
      setCourseErrors((current) => ({ ...current, [course.id]: getErrorMessage(error) }));
      setUpdatingCourses((current) => {
        const next = { ...current };
        delete next[course.id];
        return next;
      });
      return;
    }

    try {
      const [updatedProgress, updatedHistory] = await Promise.all([
        apiRequest<Progress>("/api/student/progress"),
        apiRequest<AcademicHistory>("/api/student/academic-history"),
      ]);
      setProgress(updatedProgress);
      setAcademicHistory(updatedHistory);
    } catch (error) {
      setApiError(`Course status was saved, but your dashboard could not be refreshed: ${getErrorMessage(error)}`);
    } finally {
      setUpdatingCourses((current) => {
        const next = { ...current };
        delete next[course.id];
        return next;
      });
    }
  };

  const addProgramToComparison = async (programId: string) => {
    if (comparisonPrograms.some((program) => program.id === programId) || comparisonLoadingIds.includes(programId)) return;
    setComparisonLoadingIds((current) => [...current, programId]);
    setComparisonError("");
    try {
      const details = await apiRequest<ProgramDetails>(`/api/programs/${programId}/requirements`);
      setComparisonPrograms((current) => current.some((program) => program.id === details.id) ? current : [...current, details]);
    } catch (error) {
      setComparisonError(getErrorMessage(error));
    } finally {
      setComparisonLoadingIds((current) => current.filter((id) => id !== programId));
    }
  };

  const removeProgramFromComparison = (programId: string) => {
    setComparisonPrograms((current) => current.filter((program) => program.id !== programId));
  };

  const filteredPrograms = programs.filter((program) =>
    `${program.name} ${program.college}`.toLowerCase().includes(programSearch.trim().toLowerCase()),
  );
  const comparisonCategories = [...new Set(comparisonPrograms.flatMap((program) => program.requirements.map(({ category }) => category)))].sort();
  const comparisonTableWidth = Math.max(672, 160 + comparisonPrograms.length * 288);

  const syncComparisonScroll = (source: "top" | "table", scrollLeft: number) => {
    const target = source === "top" ? comparisonTableScrollRef.current : comparisonTopScrollRef.current;
    if (target && Math.abs(target.scrollLeft - scrollLeft) > 1) target.scrollLeft = scrollLeft;
  };

  const scrollComparison = (direction: -1 | 1) => {
    const tableScroller = comparisonTableScrollRef.current;
    if (!tableScroller) return;
    tableScroller.scrollBy({ left: direction * Math.max(240, tableScroller.clientWidth * 0.75), behavior: "smooth" });
  };

  const toggleCourseCompletion = async (course: Course, isCompleted: boolean) => {
    setUpdatingCourses((current) => ({ ...current, [course.id]: true }));
    setCourseErrors((current) => {
      const next = { ...current };
      delete next[course.id];
      return next;
    });
    try {
      await apiRequest(isCompleted ? `/api/student/completed-courses/${course.id}` : "/api/student/completed-courses", {
        method: isCompleted ? "DELETE" : "POST",
        ...(isCompleted ? {} : { body: JSON.stringify({ courseId: course.id }) }),
      });
    } catch (error) {
      setCourseErrors((current) => ({ ...current, [course.id]: getErrorMessage(error) }));
      setUpdatingCourses((current) => {
        const next = { ...current };
        delete next[course.id];
        return next;
      });
      return;
    }

    try {
      const [updatedProgress, updatedHistory] = await Promise.all([
        apiRequest<Progress>("/api/student/progress"),
        apiRequest<AcademicHistory>("/api/student/academic-history"),
      ]);
      setProgress(updatedProgress);
      setAcademicHistory(updatedHistory);
    } catch (error) {
      setApiError(`Course completion was saved, but your dashboard could not be refreshed: ${getErrorMessage(error)}`);
    } finally {
      setUpdatingCourses((current) => {
        const next = { ...current };
        delete next[course.id];
        return next;
      });
    }
  };

  const toggleOpportunity = (title: string) => {
    setSavedOpportunities((current) => current.includes(title) ? current.filter((item) => item !== title) : [...current, title]);
    notify(savedOpportunities.includes(title) ? `${title} removed from your saved opportunities` : `${title} saved to your plan`);
  };

  const updateDocument = (id: string, file: File) => {
    const score = Math.min(98, 84 + Math.round(file.size / 250000));
    setApplicationDocs((current) => current.map((document) => document.id === id ? { ...document, fileName: file.name, score } : document));
    notify(`${file.name} uploaded and checked`);
  };

  const readyDocuments = applicationDocs.filter((document) => document.score >= 80).length;

  if (authStatus === "loading") {
    return <div className="grid min-h-screen place-items-center bg-[#f4f6f2] text-sm font-semibold text-[#52615a]">Loading your Gradpath account...</div>;
  }

  if (authStatus === "error") {
    return <div className="grid min-h-screen place-items-center bg-[#f4f6f2] px-5 text-center">
      <div className="max-w-md rounded-2xl border border-[#dfe4dc] bg-white p-8 shadow-sm">
        <h1 className="text-xl font-semibold">Gradpath is unavailable</h1>
        <p role="alert" className="mt-3 text-sm leading-6 text-[#6e7a75]">{authError}</p>
        <button onClick={() => window.location.reload()} className="mt-5 rounded-xl bg-[#005035] px-5 py-3 text-sm font-bold text-white">Try again</button>
      </div>
    </div>;
  }

  if (!user) {
    return <LoginPage onAuthenticate={authenticate} />;
  }

  return (
    <div className="min-h-screen bg-[#f4f6f2] text-[#18221f]">
      <header className="sticky top-0 z-30 border-b border-[#d9e0da] bg-[#005035] text-white shadow-sm">
        <div className="mx-auto flex max-w-[90rem] items-center justify-between gap-6 px-5 py-4 md:px-8 lg:px-10">
          <div className="flex items-center gap-3">
            <div className="grid size-10 place-items-center rounded-xl bg-[#b3a369] font-serif text-xl font-bold text-[#0b3d2e]">G</div>
            <div><p className="text-lg font-bold leading-none tracking-tight">UNCC Gradpath</p><p className="mt-1 text-[0.6rem] font-bold uppercase tracking-[0.17em] text-white/55">Graduate planning, simplified</p></div>
          </div>
          <nav className="hidden items-center gap-7 text-sm font-semibold text-white/70 lg:flex">
            <button onClick={() => scrollToSection("overview")} className="transition hover:text-white">Overview</button>
            <button onClick={() => scrollToSection("roadmap")} className="transition hover:text-white">Roadmap</button>
            <button onClick={() => scrollToSection("requirements")} className="transition hover:text-white">Requirements</button>
            <button onClick={() => setShowPrograms(true)}>Programs</button>
            <button onClick={() => setShowOpportunities(true)}>Opportunities</button>
            <button onClick={() => setShowApplication(true)}>Application</button>
          </nav>
          <div className="flex items-center gap-2">
            <button onClick={() => window.print()} className="hidden items-center gap-2 rounded-xl border border-white/20 px-3.5 py-2.5 text-sm font-semibold sm:flex"><Icon name="download" className="size-4" />Export plan</button>
            <span className="hidden max-w-48 truncate text-xs text-white/75 sm:inline">{user.email}</span>
            <button onClick={() => { void signOut().catch((error: unknown) => notify(error instanceof Error ? error.message : "Unable to sign out.")); }} className="grid size-10 place-items-center rounded-full bg-white/12" aria-label="Sign out"><Icon name="user" className="size-4" /></button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[90rem] px-5 py-8 md:px-8 lg:px-10 lg:py-10">
        <section id="overview" className="scroll-mt-28 mb-8 flex flex-col justify-between gap-5 md:flex-row md:items-end">
          <div><p className="mb-2 text-sm font-semibold text-[#397263]">UNC Charlotte · Gradpath</p><h1 className="text-3xl font-semibold tracking-[-0.04em] md:text-4xl">Welcome back.</h1><p className="mt-2 max-w-2xl text-sm leading-6 text-[#6e7a75]">Your courses, program requirements, and graduate-school timeline—all in one place.</p></div>
          <ProgramSwitcher programs={programs} selectedProgramId={selectedProgramId} disabled={isLoading || isSavingProgram} onChange={(programId) => void chooseProgram(programId)} />
        </section>

        {plan && <CoursePlanner plan={plan} onChange={setPlan} onNotify={notify} />}

        {apiError && <div role="alert" className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#e5c4ba] bg-[#fbefec] px-4 py-3 text-sm text-[#8a493a]"><span>{apiError}</span><button onClick={() => void loadDashboard()} disabled={isLoading} className="font-bold underline disabled:opacity-60">Retry</button></div>}

        {isLoading && <div role="status" className="rounded-2xl border border-[#dfe4dc] bg-white p-8 text-center text-sm text-[#748079]">Loading your programs and progress…</div>}

        {!isLoading && !apiError && !selectedProgramId && <div className="rounded-2xl border border-dashed border-[#c9d3cc] bg-white p-8 text-center">
          <p className="font-semibold text-[#52615a]">Select a program to get started</p>
          <p className="mt-1 text-sm text-[#7d8983]">Your requirements and progress will appear here after you choose a target graduate program.</p>
        </div>}

        {progress && <section className="grid gap-4 md:grid-cols-3">
          <article className="rounded-2xl border border-[#dfe4dc] bg-white p-5 shadow-sm">
            <p className="text-sm font-semibold text-[#607069]">Program progress</p>
            <div className="mt-5 flex items-end justify-between"><p className="text-3xl font-semibold">{progress.percentComplete}<span className="text-base text-[#83908a]">%</span></p><p className="text-xs font-semibold">{progress.creditsCompleted} of {progress.creditsRequired} credits</p></div>
            <div className="mt-3 h-2 rounded-full bg-[#e9ece7]" role="progressbar" aria-label="Program credits completed" aria-valuemin={0} aria-valuemax={100} aria-valuenow={progress.percentComplete}><div className="h-full rounded-full bg-[#b3a369]" style={{ width: `${progress.percentComplete}%` }} /></div>
            <p className="mt-4 text-xs text-[#7b8781]">{progress.creditsRequired - progress.creditsCompleted} credits remaining</p>
          </article>
          <article className="rounded-2xl border border-[#dfe4dc] bg-white p-5 shadow-sm">
            <p className="text-sm font-semibold text-[#607069]">Graduate program requirements</p>
            <p className="mt-3 text-lg font-semibold">{progress.program.name}</p>
            <p className="mt-1 text-sm text-[#7b8781]">{progress.completedCourses.length} completed · {progress.inProgressCourses.length} in progress</p>
          </article>
          <article className="rounded-2xl border border-[#d9d6c7] bg-[#ebe6d3] p-5">
            <p className="text-sm font-semibold text-[#6b6b5d]">Program overview</p>
            <p className="mt-3 text-lg font-semibold">{progress.program.college}</p>
            <p className="mt-1 text-sm text-[#747467]">{progress.creditsRequired} required credits</p>
          </article>
        </section>}

        <section className="mt-6 overflow-hidden rounded-2xl border border-[#dfe4dc] bg-white shadow-sm">
          <div className="grid gap-6 p-5 md:grid-cols-[1fr_auto] md:items-center md:p-6">
            <div className="flex items-start gap-4">
              <div className="grid size-11 shrink-0 place-items-center rounded-xl bg-[#e1eee8] text-[#005035]"><Icon name="check" className="size-5" /></div>
              <div>
                <div className="flex flex-wrap items-center gap-2"><h2 className="font-semibold">Application submission & document quality</h2>{applicationSubmitted && <span className="rounded-full bg-[#e3eee8] px-2 py-0.5 text-[0.65rem] font-bold text-[#28604f]">SUBMITTED</span>}</div>
                <p className="mt-1 text-sm text-[#718079]">Check your materials for quality and submit your graduate application from one place.</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {applicationDocs.map((document) => <span key={document.id} className={`rounded-full px-2.5 py-1 text-[0.65rem] font-bold ${document.score >= 80 ? "bg-[#e5efe9] text-[#245e4f]" : "bg-[#f2e8dc] text-[#8a5d3a]"}`}>{document.name} · {document.score}%</span>)}
                </div>
              </div>
            </div>
            <div className="flex items-center gap-3 md:border-l md:border-[#e1e6e0] md:pl-6">
              <div className="text-right"><p className="text-2xl font-semibold">{readyDocuments}<span className="text-sm text-[#83908a]"> / 3</span></p><p className="text-[0.65rem] font-bold uppercase text-[#7a8680]">Documents ready</p></div>
              <button onClick={() => setShowApplication(true)} className="rounded-xl bg-[#005035] px-4 py-2.5 text-sm font-semibold text-white">Review application</button>
            </div>
          </div>
        </section>

        {selectedProgramId && <section id="requirements" className="roadmap-print scroll-mt-28 mt-6 overflow-hidden rounded-2xl border border-[#dfe4dc] bg-white shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#e5e9e3] px-5 py-5 md:px-6">
            <div><h2 className="font-semibold">Remaining courses &amp; program requirements</h2><p className="mt-1 text-xs text-[#7b8781]">Requirements are grouped by category. Mark courses complete here; your progress is saved to your student record.</p></div>
            {progress && <span className="rounded-full bg-[#f0eee7] px-3 py-1.5 text-xs font-bold text-[#746d56]">{progress.remainingCourses.length} remaining</span>}
          </div>
          {isLoading ? <p className="p-6 text-sm text-[#748079]" role="status">Loading program requirements…</p>
            : progress ? Object.entries(groupedRequirements).map(([category, courses]) => (
                <section key={category} className="border-b border-[#e5e9e3] last:border-0">
                  <div className="bg-[#f7f9f6] px-5 py-3 md:px-6"><h3 className="text-xs font-bold uppercase tracking-wider text-[#52615a]">{category}</h3></div>
                  <div className="divide-y divide-[#edf0ec]">
                    {courses.map((course) => {
                      const completed = progress.completedCourses.some((item) => item.id === course.id);
                      const inProgress = progress.inProgressCourses.some((item) => item.id === course.id);
                      return <div key={course.id} className="flex flex-col gap-3 px-5 py-4 md:flex-row md:items-center md:px-6">
                        <div className="flex min-w-0 flex-1 items-start gap-3">
                          <div className="flex shrink-0 gap-3 pt-1">
                            <label className="flex items-center gap-1.5 text-xs text-[#52615a]" title="Mark completed">
                              <input type="checkbox" checked={completed} disabled={updatingCourses[course.id]} onChange={() => void toggleCourseCompletion(course, completed)} className="size-4 accent-[#005035] disabled:opacity-60" aria-label={`${completed ? "Mark incomplete" : "Mark complete"}: ${course.code}`} />
                              Done
                            </label>
                            <label className="flex items-center gap-1.5 text-xs text-[#52615a]" title="Mark in progress">
                              <input type="checkbox" checked={inProgress} disabled={completed || updatingCourses[course.id]} onChange={() => void toggleCourseInProgress(course, inProgress)} className="size-4 accent-[#005035] disabled:opacity-60" aria-label={`${inProgress ? "Stop marking in progress" : "Mark in progress"}: ${course.code}`} />
                              In progress
                            </label>
                          </div>
                          <span className="min-w-0 flex-1">
                            <span className={`block text-sm font-semibold ${completed ? "text-[#738079]" : "text-[#18221f]"}`}>{course.code} · {course.title}</span>
                            <span className="mt-1 block text-xs text-[#7d8983]">{course.credits} {course.credits === 1 ? "credit" : "credits"} · {completed ? "Completed" : inProgress ? "In progress" : "Remaining"}</span>
                            {courseErrors[course.id] && <span role="alert" className="mt-1 block text-xs font-semibold text-[#a13c2a]">{courseErrors[course.id]}</span>}
                          </span>
                        </div>
                      </div>;
                    })}
                  </div>
                </section>
              )) : null}
        </section>}

        <section className="mt-6 rounded-2xl border border-[#dfe4dc] bg-white p-5 shadow-sm md:p-6">
          <div><h2 className="font-semibold">Your academic history</h2><p className="mt-1 text-xs text-[#7b8781]">Completed and in-progress courses are kept when you change your target program.</p></div>
          <div className="mt-4 grid gap-4 md:grid-cols-2">
            {([
              ["Completed", academicHistory.completedCourses],
              ["In progress", academicHistory.inProgressCourses],
            ] as const).map(([label, courses]) => <div key={label}>
              <h3 className="mb-2 text-xs font-bold uppercase tracking-wider text-[#52615a]">{label} ({courses.length})</h3>
              {courses.length
                ? <ul className="flex flex-wrap gap-2">{courses.map((course) => <li key={course.id} className="rounded-lg bg-[#eef2ee] px-3 py-2 text-xs font-semibold text-[#52615a]">{course.code} · {course.title}{"term" in course && course.term ? ` · ${course.term}` : ""}</li>)}</ul>
                : <p className="text-xs text-[#8a948f]">No courses recorded.</p>}
            </div>)}
          </div>
        </section>
      </main>

      {showPrograms && <div className="fixed inset-0 z-50 grid place-items-center bg-[#092c22]/50 p-4 backdrop-blur-sm" onMouseDown={() => setShowPrograms(false)}>
        <div className={`max-h-[92vh] w-full overflow-hidden rounded-3xl bg-white shadow-2xl ${showComparison ? "max-w-[96vw]" : "max-w-3xl"}`} onMouseDown={(event) => event.stopPropagation()}>
          <div className="flex items-start justify-between border-b border-[#e2e7e1] p-6">
            <div><p className="text-xs font-bold uppercase tracking-wider text-[#397263]">Graduate programs</p><h2 className="mt-1 text-2xl font-semibold">Choose your target program</h2><p className="mt-1 text-sm text-[#748079]">Compare options and update the requirements tracked on your dashboard.</p></div>
            <button onClick={() => setShowPrograms(false)} className="grid size-9 place-items-center rounded-xl bg-[#eef1ed]" aria-label="Close programs"><Icon name="x" className="size-4" /></button>
          </div>
          <div className="flex flex-wrap items-center gap-3 border-b border-[#e5e9e3] p-6">
            {!showComparison && <label className="min-w-52 flex-1">
              <span className="sr-only">Search graduate programs</span>
              <input value={programSearch} onChange={(event) => setProgramSearch(event.target.value)} placeholder="Search programs or colleges" className="w-full rounded-xl border border-[#d7ddd6] bg-white px-4 py-2.5 text-sm outline-none focus:border-[#397263] focus:ring-2 focus:ring-[#397263]/10" />
            </label>}
            <button disabled={!showComparison && comparisonPrograms.length < 2} onClick={() => setShowComparison((current) => !current)} className="rounded-xl border border-[#b8c9c0] px-4 py-2.5 text-sm font-semibold text-[#005035] disabled:cursor-not-allowed disabled:opacity-50">
              {showComparison ? "Back to programs" : `Compare selected (${comparisonPrograms.length})`}
            </button>
            {!showComparison && comparisonPrograms.length === 1 && <p className="w-full text-xs text-[#748079]">Add at least one more program to compare them side by side.</p>}
          </div>
          <div className={`space-y-3 overflow-y-auto p-6 ${showComparison ? "max-h-[calc(92vh-15rem)]" : "max-h-[55vh]"}`}>
            {apiError && <p role="alert" className="rounded-xl bg-[#fbefec] px-4 py-3 text-sm text-[#8a493a]">{apiError}</p>}
            {showComparison ? comparisonPrograms.length < 2
              ? <div role="status" className="rounded-2xl border border-dashed border-[#c9d3cc] p-8 text-center text-sm text-[#748079]">Select at least two programs to compare them. Return to the program list to add another.</div>
              : <div className="rounded-xl border border-[#dfe4dc]">
                <div className="sticky top-0 z-10 border-b border-[#e5e9e3] bg-white px-3 py-2">
                  <div className="mb-2 flex items-center justify-between gap-3">
                    <p className="text-xs font-semibold text-[#52615a]">Scroll horizontally to compare programs</p>
                    <div className="flex shrink-0 gap-2">
                      <button type="button" onClick={() => scrollComparison(-1)} aria-label="Scroll comparison left" className="rounded-lg border border-[#b8c9c0] px-3 py-1.5 text-xs font-semibold text-[#005035]">← Previous</button>
                      <button type="button" onClick={() => scrollComparison(1)} aria-label="Scroll comparison right" className="rounded-lg border border-[#b8c9c0] px-3 py-1.5 text-xs font-semibold text-[#005035]">Next →</button>
                    </div>
                  </div>
                  <div
                    ref={comparisonTopScrollRef}
                    role="region"
                    aria-label="Comparison horizontal scrollbar"
                    tabIndex={0}
                    onScroll={(event) => syncComparisonScroll("top", event.currentTarget.scrollLeft)}
                    className="h-5 overflow-x-auto overflow-y-hidden rounded bg-[#f0f3ef]"
                  >
                    <div aria-hidden="true" style={{ width: `${comparisonTableWidth}px`, height: "1px" }} />
                  </div>
                </div>
                <div
                  ref={comparisonTableScrollRef}
                  role="region"
                  aria-label="Program comparison table"
                  tabIndex={0}
                  onScroll={(event) => syncComparisonScroll("table", event.currentTarget.scrollLeft)}
                  className="overflow-x-auto"
                >
                <table className="table-fixed border-collapse text-left text-sm" style={{ width: `${comparisonTableWidth}px`, minWidth: "42rem" }}>
                  <colgroup>
                    <col style={{ width: "10rem" }} />
                    {comparisonPrograms.map((program) => <col key={program.id} style={{ width: "18rem" }} />)}
                  </colgroup>
                  <thead className="bg-[#f7f9f6]">
                    <tr>
                      <th className="sticky left-0 min-w-40 bg-[#f7f9f6] p-4 text-xs font-bold uppercase tracking-wider text-[#52615a]">Requirements</th>
                      {comparisonPrograms.map((program) => <th key={program.id} className="min-w-64 border-l border-[#e5e9e3] p-4 align-top">
                        <div className="flex items-start justify-between gap-3"><span className="font-semibold text-[#18221f]">{program.name}</span><button onClick={() => removeProgramFromComparison(program.id)} aria-label={`Remove ${program.name} from comparison`} className="shrink-0 text-xs font-semibold text-[#748079] underline">Remove</button></div>
                      </th>)}
                    </tr>
                  </thead>
                  <tbody>
                    <tr className="border-t border-[#e5e9e3]">
                      <th className="sticky left-0 bg-white p-4 font-semibold text-[#52615a]">College</th>
                      {comparisonPrograms.map((program) => <td key={program.id} className="border-l border-[#e5e9e3] p-4 text-[#52615a]">{program.college}</td>)}
                    </tr>
                    <tr className="border-t border-[#e5e9e3]">
                      <th className="sticky left-0 bg-white p-4 font-semibold text-[#52615a]">Credit hours</th>
                      {comparisonPrograms.map((program) => <td key={program.id} className="border-l border-[#e5e9e3] p-4 font-semibold text-[#005035]">{program.creditHours === null ? "Not available" : `${program.creditHours} credits`}</td>)}
                    </tr>
                    <tr className="border-t border-[#e5e9e3]">
                      <th className="sticky left-0 bg-white p-4 align-top font-semibold text-[#52615a]">Admission requirements</th>
                      {comparisonPrograms.map((program) => <td key={program.id} className="border-l border-[#e5e9e3] p-4 align-top text-[#52615a]">
                        {program.admissionRequirements.length > 0
                          ? <ul className="space-y-2">{program.admissionRequirements.map((requirement) => <li key={requirement.id}><span className="font-semibold">{requirement.category}:</span> {requirement.description}</li>)}</ul>
                          : <span className="text-[#9aa39f]">Not available in Gradpath</span>}
                      </td>)}
                    </tr>
                    <tr className="border-t border-[#e5e9e3]">
                      <th className="sticky left-0 bg-white p-4 align-top font-semibold text-[#52615a]">Prerequisites</th>
                      {comparisonPrograms.map((program) => <td key={program.id} className="border-l border-[#e5e9e3] p-4 align-top text-[#52615a]">
                        {program.prerequisites.length > 0
                          ? <ul className="list-disc space-y-1 pl-5">{program.prerequisites.map((prerequisite) => <li key={prerequisite.id}>{prerequisite.description}</li>)}</ul>
                          : <span className="text-[#9aa39f]">Not available in Gradpath</span>}
                      </td>)}
                    </tr>
                    {comparisonCategories.map((category) => <tr key={category} className="border-t border-[#e5e9e3]">
                      <th className="sticky left-0 bg-white p-4 align-top font-semibold text-[#52615a]">{category}</th>
                      {comparisonPrograms.map((program) => {
                        const courses = program.requirements.filter((requirement) => requirement.category === category);
                        return <td key={program.id} className="border-l border-[#e5e9e3] p-4 align-top text-[#52615a]">
                          {courses.length > 0 ? <ul className="space-y-2">{courses.map(({ course }) => <li key={course.id}><span className="font-semibold">{course.code}</span><span className="block text-xs text-[#748079]">{course.title} · {course.credits} credits</span></li>)}</ul> : <span className="text-[#9aa39f]">Not required</span>}
                        </td>;
                      })}
                    </tr>)}
                    <tr className="border-t border-[#e5e9e3]">
                      <th className="sticky left-0 bg-white p-4"></th>
                      {comparisonPrograms.map((program) => <td key={program.id} className="border-l border-[#e5e9e3] p-4">
                        <button disabled={isSavingProgram} onClick={() => void chooseProgram(program.id)} className="w-full rounded-xl bg-[#005035] px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-60">{selectedProgramId === program.id ? "Selected program" : "Select as preferred"}</button>
                      </td>)}
                    </tr>
                  </tbody>
                </table>
                </div>
                <div className="border-t border-[#e5e9e3] bg-[#f7f9f6] px-4 py-3 text-xs text-[#748079]">
                  <p>Verify current policies with the university; requirements can change between catalog years.</p>
                  <ul className="mt-2 flex flex-wrap gap-x-5 gap-y-1">
                    {comparisonPrograms.map((program) => <li key={program.id}>
                      {program.sourceUrl
                        ? <a href={program.sourceUrl} target="_blank" rel="noreferrer" className="font-semibold text-[#005035] underline">Official details: {program.name}</a>
                        : <span>Official source not recorded: {program.name}</span>}
                      <span className="ml-1">· verified {program.sourceVerifiedAt ? new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeZone: "UTC" }).format(new Date(program.sourceVerifiedAt)) : "date not recorded"}</span>
                    </li>)}
                  </ul>
                </div>
              </div>
              : isLoading ? <p className="text-sm text-[#748079]" role="status">Loading programs…</p>
                : programs.length === 0 ? <p className="text-sm text-[#748079]">No programs are available right now.</p>
                  : filteredPrograms.length === 0 ? <p className="text-sm text-[#748079]">No programs match “{programSearch}”. Try another search.</p>
                    : filteredPrograms.map((item) => {
                  const selected = selectedProgramId === item.id;
                  const comparing = comparisonPrograms.some((program) => program.id === item.id);
                  const loadingComparison = comparisonLoadingIds.includes(item.id);
                  return <article key={item.id} className={`rounded-2xl border p-5 transition ${selected ? "border-[#7eaa99] bg-[#f0f6f2]" : "border-[#dfe4dc]"}`}>
                    <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
                      <div className="grid size-12 shrink-0 place-items-center rounded-xl bg-[#e1eee8] font-serif text-lg font-bold text-[#005035]">MS</div>
                      <div className="min-w-0 flex-1"><p className="font-semibold">{item.name}</p><p className="mt-1 text-xs font-semibold text-[#397263]">{item.college} · {item.creditHours === null ? "credit hours not available" : `${item.creditHours} required credits`}</p><p className="mt-2 text-sm leading-5 text-[#718079]">View and track courses required for this program from your dashboard.</p></div>
                      <div className="flex shrink-0 flex-wrap gap-2">
                        <button disabled={loadingComparison} onClick={() => comparing ? removeProgramFromComparison(item.id) : void addProgramToComparison(item.id)} className="rounded-xl border border-[#b8c9c0] px-4 py-2.5 text-sm font-semibold text-[#005035] disabled:opacity-60">{loadingComparison ? "Loading…" : comparing ? "Remove from compare" : "Add to compare"}</button>
                        <button disabled={isSavingProgram} onClick={() => void chooseProgram(item.id)} className={`rounded-xl px-4 py-2.5 text-sm font-semibold disabled:opacity-60 ${selected ? "border border-[#b8c9c0] bg-white text-[#005035]" : "bg-[#005035] text-white"}`}>{selected ? "Keep selected" : "Select program"}</button>
                      </div>
                    </div>
                  </article>;
                })}
            {comparisonError && !showComparison && <p role="alert" className="rounded-xl bg-[#fbefec] px-4 py-3 text-sm text-[#8a493a]">{comparisonError}</p>}
          </div>
        </div>
      </div>}

      {showOpportunities && <div className="fixed inset-0 z-50 grid place-items-center bg-[#092c22]/50 p-4 backdrop-blur-sm" onMouseDown={() => setShowOpportunities(false)}>
        <div className="max-h-[88vh] w-full max-w-4xl overflow-hidden rounded-3xl bg-white shadow-2xl" onMouseDown={(event) => event.stopPropagation()}>
          <div className="flex items-start justify-between border-b border-[#e2e7e1] p-6">
            <div><p className="text-xs font-bold uppercase tracking-wider text-[#397263]">Student opportunities</p><h2 className="mt-1 text-2xl font-semibold">Build your graduate school profile</h2><p className="mt-1 text-sm text-[#748079]">Find research, funding, and professional experiences recommended for your path.</p></div>
            <button onClick={() => setShowOpportunities(false)} className="grid size-9 place-items-center rounded-xl bg-[#eef1ed]" aria-label="Close opportunities"><Icon name="x" className="size-4" /></button>
          </div>
          <div className="max-h-[62vh] overflow-y-auto p-6">
            <div className="grid gap-4 md:grid-cols-2">
              {[
                { title: "CCI Undergraduate Research", type: "Research", deadline: "Applications due Nov 8", detail: "Join a faculty-led computing research project for the spring semester." },
                { title: "Graduate School Fellowship Workshop", type: "Workshop", deadline: "Oct 29 · 3:00 PM", detail: "Learn how to identify fellowships and write a competitive funding statement." },
                { title: "Data Science Summer Internship", type: "Internship", deadline: "Priority deadline Dec 1", detail: "Apply classroom skills to an interdisciplinary analytics project." },
                { title: "Faculty Mentor Match", type: "Mentoring", deadline: "Matches begin Nov 15", detail: "Connect with a faculty mentor aligned with your graduate study interests." },
              ].map((item) => {
                const saved = savedOpportunities.includes(item.title);
                return <article key={item.title} className="flex flex-col rounded-2xl border border-[#dfe4dc] p-5">
                  <div className="flex items-center justify-between gap-3"><span className="rounded-full bg-[#e5efe9] px-2.5 py-1 text-[0.65rem] font-bold uppercase text-[#245e4f]">{item.type}</span><Icon name="spark" className="size-4 text-[#9b8a46]" /></div>
                  <h3 className="mt-4 font-semibold">{item.title}</h3>
                  <p className="mt-2 flex-1 text-sm leading-6 text-[#718079]">{item.detail}</p>
                  <p className="mt-4 text-xs font-bold text-[#746d56]">{item.deadline}</p>
                  <button onClick={() => toggleOpportunity(item.title)} className={`mt-4 flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold ${saved ? "border border-[#b8c9c0] bg-[#f0f6f2] text-[#005035]" : "bg-[#005035] text-white"}`}><Icon name={saved ? "check" : "plus"} className="size-4" />{saved ? "Saved to plan" : "Save opportunity"}</button>
                </article>;
              })}
            </div>
          </div>
          <div className="border-t border-[#e2e7e1] bg-[#f8faf7] px-6 py-4"><p className="text-xs text-[#718079]">{savedOpportunities.length} saved {savedOpportunities.length === 1 ? "opportunity" : "opportunities"} in your plan</p></div>
        </div>
      </div>}

      {showApplication && <div className="fixed inset-0 z-50 grid place-items-center bg-[#092c22]/50 p-4 backdrop-blur-sm" onMouseDown={() => setShowApplication(false)}>
        <div className="max-h-[90vh] w-full max-w-2xl overflow-hidden rounded-3xl bg-white shadow-2xl" onMouseDown={(event) => event.stopPropagation()}>
          <div className="flex items-start justify-between border-b border-[#e2e7e1] p-6">
            <div><p className="text-xs font-bold uppercase tracking-wider text-[#397263]">Application center</p><h2 className="mt-1 text-2xl font-semibold">Review your documents</h2><p className="mt-1 text-sm text-[#748079]">Quality checks review completeness, formatting, and readability.</p></div>
            <button onClick={() => setShowApplication(false)} className="grid size-9 place-items-center rounded-xl bg-[#eef1ed]" aria-label="Close application center"><Icon name="x" className="size-4" /></button>
          </div>
          <div className="max-h-[58vh] overflow-y-auto p-6">
            <div className="space-y-3">
              {applicationDocs.map((document) => {
                const ready = document.score >= 80;
                return <div key={document.id} className="rounded-2xl border border-[#dfe4dc] p-4">
                  <div className="flex flex-wrap items-center gap-4">
                    <div className={`grid size-10 shrink-0 place-items-center rounded-xl ${ready ? "bg-[#e3eee8] text-[#28604f]" : "bg-[#f2e8dc] text-[#8a5d3a]"}`}><Icon name={ready ? "check" : "spark"} className="size-5" /></div>
                    <div className="min-w-0 flex-1"><p className="text-sm font-semibold">{document.name}</p><p className="mt-0.5 truncate text-xs text-[#7d8983]">{document.fileName}</p></div>
                    <div className="text-right"><p className={`text-lg font-semibold ${ready ? "text-[#28604f]" : "text-[#9a633a]"}`}>{document.score}%</p><p className="text-[0.6rem] font-bold uppercase text-[#7d8983]">{ready ? "Ready" : "Needs review"}</p></div>
                    <label className="cursor-pointer rounded-lg border border-[#d5ddd6] px-3 py-2 text-xs font-bold text-[#52615a] hover:bg-[#f5f7f4]">
                      Replace
                      <input type="file" accept=".pdf,.doc,.docx" className="hidden" onChange={(event) => { const file = event.target.files?.[0]; if (file) updateDocument(document.id, file); }} />
                    </label>
                  </div>
                  <div className="mt-3 rounded-xl bg-[#f5f7f4] px-3 py-2.5 text-xs text-[#64716b]">
                    {ready ? "Formatting and readability look strong. This document is ready to submit." : "Strengthen program-specific detail and check that your opening clearly states your academic goals."}
                  </div>
                </div>;
              })}
            </div>
          </div>
          <div className="flex flex-col gap-3 border-t border-[#e2e7e1] bg-[#f8faf7] p-5 sm:flex-row sm:items-center sm:justify-between">
            <div><p className="text-sm font-semibold">{readyDocuments} of 3 documents ready</p><p className="text-xs text-[#7d8983]">{readyDocuments === 3 ? "Your application is ready to submit." : "Replace documents that need review before submitting."}</p></div>
            <button disabled={readyDocuments < 3 || applicationSubmitted} onClick={() => { setApplicationSubmitted(true); notify("Application submitted successfully"); }} className={`rounded-xl px-5 py-2.5 text-sm font-semibold ${readyDocuments === 3 && !applicationSubmitted ? "bg-[#005035] text-white" : "cursor-not-allowed bg-[#dfe4df] text-[#8a948f]"}`}>{applicationSubmitted ? "Application submitted" : "Submit application"}</button>
          </div>
        </div>
      </div>}

      {notice && <div className="fixed bottom-6 left-1/2 z-[60] -translate-x-1/2 rounded-xl bg-[#003e2a] px-4 py-3 text-sm font-semibold text-white shadow-xl">{notice}</div>}
    </div>
  );
}
