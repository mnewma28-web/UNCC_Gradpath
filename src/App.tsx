import { useEffect, useMemo, useRef, useState, type DragEvent, type FormEvent, type ReactNode } from "react";

type Course = { code: string; name: string; credits: number; area: string; program: string };
type ApplicationDocument = { id: string; name: string; fileName: string; score: number };
type ProgramRequirement = { name: string; complete: boolean };
type ProgramProgress = { readiness: number; completedMilestones: number; totalMilestones: number; requirements: ProgramRequirement[]; nextMilestone: string };
type TermKey = "fall" | "spring" | "summer";
type AuthMode = "login" | "signup";
type PersistedPlan = { program: string; terms: Record<TermKey, string[]>; savedCourses: string[] };
type SessionResponse = { user: { email: string }; plan: PersistedPlan };
type IconName = "book" | "calendar" | "check" | "chevron" | "download" | "grip" | "plus" | "search" | "spark" | "user" | "x";

function Icon({ name, className = "size-5" }: { name: IconName; className?: string }) {
  const paths: Record<IconName, ReactNode> = {
    book: <><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" /><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2Z" /></>,
    calendar: <><path d="M8 2v4M16 2v4M3 10h18" /><rect width="18" height="18" x="3" y="4" rx="2" /></>,
    check: <path d="m5 12 4 4L19 6" />,
    chevron: <path d="m6 9 6 6 6-6" />,
    download: <><path d="M12 3v12m0 0 4-4m-4 4-4-4M5 21h14" /></>,
    grip: <><circle cx="9" cy="6" r="1" fill="currentColor" stroke="none" /><circle cx="15" cy="6" r="1" fill="currentColor" stroke="none" /><circle cx="9" cy="12" r="1" fill="currentColor" stroke="none" /><circle cx="15" cy="12" r="1" fill="currentColor" stroke="none" /><circle cx="9" cy="18" r="1" fill="currentColor" stroke="none" /><circle cx="15" cy="18" r="1" fill="currentColor" stroke="none" /></>,
    plus: <path d="M12 5v14M5 12h14" />,
    search: <><circle cx="11" cy="11" r="7" /><path d="m20 20-4-4" /></>,
    spark: <path d="m12 3-1.4 4.2a5 5 0 0 1-3.2 3.2L3 12l4.4 1.6a5 5 0 0 1 3.2 3.2L12 21l1.4-4.2a5 5 0 0 1 3.2-3.2L21 12l-4.4-1.6a5 5 0 0 1-3.2-3.2L12 3Z" />,
    user: <><circle cx="12" cy="8" r="4" /><path d="M4 21a8 8 0 0 1 16 0" /></>,
    x: <path d="m6 6 12 12M18 6 6 18" />,
  };
  return <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[name]}</svg>;
}

const catalog: Course[] = [
  { code: "ITCS 5356", name: "Introduction to Machine Learning", credits: 3, area: "Foundations core", program: "M.S. Computer Science" },
  { code: "ITCS 6114", name: "Algorithms and Data Structures", credits: 3, area: "Foundations core", program: "M.S. Computer Science" },
  { code: "ITCS 6120", name: "Computer Graphics", credits: 3, area: "AI, robotics, and gaming core", program: "M.S. Computer Science" },
  { code: "ITCS 6150", name: "Artificial Intelligence", credits: 3, area: "AI, robotics, and gaming core", program: "M.S. Computer Science" },
  { code: "ITCS 6151", name: "Intelligent Robotics", credits: 3, area: "AI, robotics, and gaming core", program: "M.S. Computer Science" },
  { code: "ITCS 6152", name: "Robot Motion Planning", credits: 3, area: "AI, robotics, and gaming core", program: "M.S. Computer Science" },
  { code: "ITCS 6156", name: "Machine Learning", credits: 3, area: "AI, robotics, and gaming core", program: "M.S. Computer Science" },
  { code: "ITCS 5122", name: "Visual Analytics", credits: 3, area: "Data science and management core", program: "M.S. Computer Science" },
  { code: "ITCS 6162", name: "Data Mining", credits: 3, area: "Data science and management core", program: "M.S. Computer Science" },
  { code: "ITCS 6190", name: "Cloud Computing for Data Analysis", credits: 3, area: "Data science and management core", program: "M.S. Computer Science" },
  { code: "ITCS 6141", name: "Computer Systems and Architecture", credits: 3, area: "Software, systems, and networks core", program: "M.S. Computer Science" },
  { code: "ITCS 6145", name: "Parallel Computing", credits: 3, area: "Software, systems, and networks core", program: "M.S. Computer Science" },
  { code: "ITCS 6166", name: "Computer Communications and Networks", credits: 3, area: "Software, systems, and networks core", program: "M.S. Computer Science" },
  { code: "ITIS 5166", name: "Network-Based Application Development", credits: 3, area: "Advanced programming core", program: "M.S. Information Technology" },
  { code: "ITIS 5180", name: "Mobile Application Development", credits: 3, area: "Advanced programming core", program: "M.S. Information Technology" },
  { code: "ITIS 6120", name: "Applied Databases", credits: 3, area: "Databases core", program: "M.S. Information Technology" },
  { code: "ITIS 6162", name: "Knowledge Discovery from Databases", credits: 3, area: "Databases core", program: "M.S. Information Technology" },
  { code: "ITIS 6112", name: "Software System Design and Implementation", credits: 3, area: "Software systems design core", program: "M.S. Information Technology" },
  { code: "ITIS 6342", name: "Information Technology Project Management", credits: 3, area: "Software systems design core", program: "M.S. Information Technology" },
  { code: "ITIS 6177", name: "System Integration", credits: 3, area: "Software systems design core", program: "M.S. Information Technology" },
  { code: "ITIS 6200", name: "Principles of Information Security and Privacy", credits: 3, area: "Required core", program: "M.S. Information Technology" },
  { code: "ITIS 6300", name: "Principles of Human-Computer Interaction", credits: 3, area: "Required core", program: "M.S. Information Technology" },
  { code: "DSBA 6160", name: "Database Systems for Data Scientists", credits: 3, area: "Required core", program: "M.S. Data Science and Business Analytics" },
  { code: "DSBA 6201", name: "Business Intelligence and Analytics", credits: 3, area: "Required core", program: "M.S. Data Science and Business Analytics" },
  { code: "DSBA 5122", name: "Visual Analytics and Storytelling", credits: 3, area: "Required core", program: "M.S. Data Science and Business Analytics" },
  { code: "DSBA 6276", name: "Strategic Business Analytics", credits: 3, area: "Required core", program: "M.S. Data Science and Business Analytics" },
  { code: "DSBA 6156", name: "Applied Machine Learning", credits: 3, area: "Required core", program: "M.S. Data Science and Business Analytics" },
  { code: "DSBA 6211", name: "Advanced Business Analytics", credits: 3, area: "Required core", program: "M.S. Data Science and Business Analytics" },
  { code: "DSBA 6390", name: "Data Science Practicum", credits: 3, area: "Capstone option", program: "M.S. Data Science and Business Analytics" },
  { code: "DSBA 6400", name: "Internship", credits: 3, area: "Capstone option", program: "M.S. Data Science and Business Analytics" },
  { code: "DSBA 6991", name: "Master's Thesis", credits: 3, area: "Capstone option", program: "M.S. Data Science and Business Analytics" },
];

const emptyTerms: Record<TermKey, Course[]> = { fall: [], spring: [], summer: [] };

const termLabels: Record<TermKey, string> = { fall: "Fall 2026", spring: "Spring 2027", summer: "Summer 2027" };
const termKeys: TermKey[] = ["fall", "spring", "summer"];

const programProgress: Record<string, ProgramProgress> = {
  "M.S. Computer Science": {
    readiness: 68,
    completedMilestones: 8,
    totalMilestones: 12,
    requirements: [
      { name: "3.0+ GPA", complete: true },
      { name: "Calculus II", complete: true },
      { name: "Data Structures", complete: true },
      { name: "Statistics", complete: true },
      { name: "Operating Systems", complete: true },
      { name: "Letters of recommendation", complete: false },
      { name: "Statement of purpose", complete: false },
    ],
    nextMilestone: "Graduate School info session",
  },
  "M.S. Data Science and Business Analytics": {
    readiness: 58,
    completedMilestones: 7,
    totalMilestones: 12,
    requirements: [
      { name: "3.0+ GPA", complete: true },
      { name: "Calculus II", complete: true },
      { name: "Statistics", complete: true },
      { name: "Programming experience", complete: true },
      { name: "Database systems", complete: true },
      { name: "Analytics coursework", complete: false },
      { name: "Statement of purpose", complete: false },
      { name: "Letters of recommendation", complete: false },
    ],
    nextMilestone: "Review analytics prerequisites",
  },
  "M.S. Information Technology": {
    readiness: 54,
    completedMilestones: 6,
    totalMilestones: 11,
    requirements: [
      { name: "3.0+ GPA", complete: true },
      { name: "Programming experience", complete: true },
      { name: "Database systems", complete: true },
      { name: "Networking", complete: true },
      { name: "Systems coursework", complete: false },
      { name: "Statement of purpose", complete: false },
      { name: "Letters of recommendation", complete: false },
    ],
    nextMilestone: "Explore IT concentrations",
  },
};

const programApplicationDocs: Record<string, ApplicationDocument[]> = {
  "M.S. Computer Science": [
    { id: "statement", name: "Statement of purpose", fileName: "SOP_draft.pdf", score: 72 },
    { id: "resume", name: "Resume / CV", fileName: "Alex_Morgan_Resume.pdf", score: 91 },
    { id: "transcript", name: "Unofficial transcript", fileName: "UNCC_Transcript.pdf", score: 96 },
  ],
  "M.S. Data Science and Business Analytics": [
    { id: "statement", name: "Statement of purpose", fileName: "SOP_draft.pdf", score: 72 },
    { id: "resume", name: "Resume / CV", fileName: "Alex_Morgan_Resume.pdf", score: 91 },
    { id: "transcript", name: "Unofficial transcript", fileName: "UNCC_Transcript.pdf", score: 96 },
    { id: "portfolio", name: "Analytics project portfolio", fileName: "No file uploaded", score: 0 },
  ],
  "M.S. Information Technology": [
    { id: "statement", name: "Statement of purpose", fileName: "SOP_draft.pdf", score: 72 },
    { id: "resume", name: "Resume / CV", fileName: "Alex_Morgan_Resume.pdf", score: 91 },
    { id: "transcript", name: "Unofficial transcript", fileName: "UNCC_Transcript.pdf", score: 96 },
    { id: "experience", name: "Technical experience summary", fileName: "No file uploaded", score: 0 },
  ],
};

const applicationRecommendations: Record<string, string> = {
  "M.S. Computer Science": "Prepare a focused statement of purpose, resume, and transcript for your computer science application.",
  "M.S. Data Science and Business Analytics": "Highlight analytics experience and add a project portfolio alongside your statement, resume, and transcript.",
  "M.S. Information Technology": "Emphasize practical IT experience and include a technical experience summary with your application materials.",
};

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

function resolveCourses(codes: string[]): Course[] {
  return codes.flatMap((code) => {
    const course = catalog.find((item) => item.code === code);
    return course ? [course] : [];
  });
}

export default function App() {
  const [user, setUser] = useState<{ email: string } | null>(null);
  const [authStatus, setAuthStatus] = useState<"loading" | "ready" | "error">("loading");
  const [authError, setAuthError] = useState("");
  const [planLoaded, setPlanLoaded] = useState(false);
  const [program, setProgram] = useState("M.S. Computer Science");
  const [terms, setTerms] = useState(emptyTerms);
  const [savedCourses, setSavedCourses] = useState<Course[]>([]);
  const [showCatalog, setShowCatalog] = useState(false);
  const [showRequirements, setShowRequirements] = useState(false);
  const [showApplication, setShowApplication] = useState(false);
  const [showPrograms, setShowPrograms] = useState(false);
  const [showOpportunities, setShowOpportunities] = useState(false);
  const [savedOpportunities, setSavedOpportunities] = useState<string[]>([]);
  const [applicationSubmitted, setApplicationSubmitted] = useState(false);
  const [applicationDocs, setApplicationDocs] = useState<ApplicationDocument[]>(programApplicationDocs["M.S. Computer Science"]);
  const [search, setSearch] = useState("");
  const [catalogProgram, setCatalogProgram] = useState("All programs");
  const [catalogTerm, setCatalogTerm] = useState<TermKey>("fall");
  const [dragOver, setDragOver] = useState<TermKey | null>(null);
  const [notice, setNotice] = useState("");
  const saveQueue = useRef<Promise<void>>(Promise.resolve());
  const activeEmail = useRef<string | null>(null);
  activeEmail.current = user?.email ?? null;
  const selectedProgramProgress = programProgress[program];

  const notify = (message: string) => {
    setNotice(message);
    window.setTimeout(() => setNotice(""), 2200);
  };

  const applyPlan = (plan: PersistedPlan) => {
    setProgram(plan.program);
    setTerms({
      fall: resolveCourses(plan.terms.fall),
      spring: resolveCourses(plan.terms.spring),
      summer: resolveCourses(plan.terms.summer),
    });
    setSavedCourses(resolveCourses(plan.savedCourses));
    setPlanLoaded(true);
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
          applyPlan(payload.plan);
          setAuthStatus("ready");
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
    applyPlan(payload.plan);
    setAuthStatus("ready");
  };

  const signOut = async () => {
    if (user && planLoaded) {
      enqueuePlanSave(user.email, {
        program,
        terms: {
          fall: terms.fall.map((course) => course.code),
          spring: terms.spring.map((course) => course.code),
          summer: terms.summer.map((course) => course.code),
        },
        savedCourses: savedCourses.map((course) => course.code),
      });
    }
    await saveQueue.current;
    const response = await fetch("/api/auth/logout", { method: "POST", credentials: "same-origin" });
    if (!response.ok) throw new Error("Unable to sign out. Please try again.");
    setUser(null);
    setPlanLoaded(false);
    setProgram("M.S. Computer Science");
    setTerms(emptyTerms);
    setSavedCourses([]);
    setSavedOpportunities([]);
    setApplicationSubmitted(false);
    setApplicationDocs(programApplicationDocs["M.S. Computer Science"]);
    setShowCatalog(false);
    setShowRequirements(false);
    setShowApplication(false);
    setShowPrograms(false);
    setShowOpportunities(false);
    setSearch("");
    setCatalogProgram("All programs");
    setCatalogTerm("fall");
  };

  useEffect(() => {
    if (!user || !planLoaded) return;

    const email = user.email;
    const plan: PersistedPlan = {
      program,
      terms: {
        fall: terms.fall.map((course) => course.code),
        spring: terms.spring.map((course) => course.code),
        summer: terms.summer.map((course) => course.code),
      },
      savedCourses: savedCourses.map((course) => course.code),
    };
    enqueuePlanSave(email, plan);
  }, [user, planLoaded, program, terms, savedCourses]);

  const filteredCatalog = useMemo(() => {
    const query = search.toLowerCase();
    return catalog.filter((course) => (catalogProgram === "All programs" || course.program === catalogProgram) && `${course.code} ${course.name} ${course.area} ${course.program}`.toLowerCase().includes(query));
  }, [catalogProgram, search]);

  const scrollToSection = (sectionId: string) => {
    document.getElementById(sectionId)?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const chooseProgram = (nextProgram: string) => {
    setProgram(nextProgram);
    setCatalogProgram(nextProgram);
    setShowPrograms(false);
    notify(`${nextProgram} selected as your target program`);
    window.setTimeout(() => scrollToSection("overview"), 100);
  };

  const toggleOpportunity = (title: string) => {
    setSavedOpportunities((current) => current.includes(title) ? current.filter((item) => item !== title) : [...current, title]);
    notify(savedOpportunities.includes(title) ? `${title} removed from your saved opportunities` : `${title} saved to your plan`);
  };

  const saveCourse = (course: Course) => {
    if (savedCourses.some((item) => item.code === course.code)) return;
    setSavedCourses((current) => [...current, course]);
    notify(`${course.code} saved to your course database`);
  };

  const unsaveCourse = (course: Course) => {
    setSavedCourses((current) => current.filter((item) => item.code !== course.code));
    notify(`${course.code} removed from your course database`);
  };

  const addCourseToRoadmap = (course: Course) => {
    const existingTerm = (Object.keys(terms) as TermKey[]).find((term) => terms[term].some((item) => item.code === course.code));
    if (existingTerm) {
      notify(`${course.code} is already planned for ${termLabels[existingTerm]}`);
      return;
    }
    setTerms((current) => ({ ...current, [catalogTerm]: [...current[catalogTerm], course] }));
    setSavedCourses((current) => current.some((item) => item.code === course.code) ? current : [...current, course]);
    notify(`${course.code} added to ${termLabels[catalogTerm]}`);
  };

  const removeCourseFromRoadmap = (term: TermKey, course: Course) => {
    setTerms((current) => ({ ...current, [term]: current[term].filter((item) => item.code !== course.code) }));
    notify(`${course.code} removed from ${termLabels[term]}`);
  };

  const handleDrop = (event: DragEvent, destination: TermKey) => {
    event.preventDefault();
    setDragOver(null);
    const [source, code] = event.dataTransfer.getData("text/plain").split(":") as [TermKey, string];
    if (!source || !code || source === destination) return;
    const course = terms[source].find((item) => item.code === code);
    if (!course) return;
    setTerms((current) => ({
      ...current,
      [source]: current[source].filter((item) => item.code !== code),
      [destination]: [...current[destination], course],
    }));
    notify(`${course.code} moved to ${termLabels[destination]}`);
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
            <button onClick={() => setShowCatalog(true)}>Course catalog</button>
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
          <div className="min-w-64 rounded-xl border border-[#d7ddd6] bg-white px-4 py-3 shadow-sm">
            <p className="text-[0.65rem] font-bold uppercase tracking-wider text-[#748079]">Target graduate program</p>
            <div className="relative mt-1"><select value={program} onChange={(e) => { setProgram(e.target.value); setCatalogProgram(e.target.value); }} className="w-full appearance-none bg-transparent pr-7 text-sm font-semibold outline-none"><option>M.S. Computer Science</option><option>M.S. Data Science and Business Analytics</option><option>M.S. Information Technology</option></select><Icon name="chevron" className="pointer-events-none absolute right-0 top-0.5 size-4" /></div>
          </div>
        </section>

        <section className="grid gap-4 md:grid-cols-3">
          <article className="rounded-2xl border border-[#dfe4dc] bg-white p-5 shadow-sm">
            <div className="flex justify-between"><p className="text-sm font-semibold text-[#607069]">Graduate readiness</p><span className="rounded-full bg-[#ece8d8] px-2.5 py-1 text-xs font-bold text-[#665c32]">On track</span></div>
            <div className="mt-5 flex items-end justify-between"><p className="text-3xl font-semibold">{selectedProgramProgress.readiness}<span className="text-base text-[#83908a]">%</span></p><p className="text-xs font-semibold">{selectedProgramProgress.completedMilestones} of {selectedProgramProgress.totalMilestones} milestones</p></div>
            <div className="mt-3 h-2 rounded-full bg-[#e9ece7]"><div className="h-full rounded-full bg-[#b3a369]" style={{ width: `${selectedProgramProgress.readiness}%` }} /></div><p className="mt-4 text-xs text-[#7b8781]">Target application · Fall 2027</p>
          </article>

          <article className="relative rounded-2xl border border-[#dfe4dc] bg-white p-5 shadow-sm">
            <div className="flex items-start justify-between"><div><p className="text-sm font-semibold text-[#607069]">Graduate program requirements</p><p className="mt-1 text-xs text-[#87918d]">{program}</p></div><span className="text-2xl font-semibold">{selectedProgramProgress.requirements.filter((item) => item.complete).length}<span className="text-sm text-[#83908a]"> / {selectedProgramProgress.requirements.length}</span></span></div>
            <div className="mt-4 grid grid-cols-2 gap-2">
              {selectedProgramProgress.requirements.filter((item) => item.complete).slice(0, 5).map((item) => <span key={item.name} className="flex h-8 min-w-0 items-center justify-center gap-1 whitespace-nowrap rounded-full bg-[#e5efe9] px-3 text-[0.65rem] font-bold text-[#245e4f]"><Icon name="check" className="size-3 shrink-0" />{item.name}</span>)}
              <button onClick={() => setShowRequirements((current) => !current)} aria-expanded={showRequirements} className="h-8 min-w-0 whitespace-nowrap rounded-full bg-[#f0eee7] px-3 text-[0.65rem] font-bold text-[#746d56]">{selectedProgramProgress.requirements.filter((item) => !item.complete).length} remaining</button>
            </div>
            {showRequirements && <div className="absolute left-5 right-5 top-[calc(100%-0.75rem)] z-20 rounded-xl border border-[#dfe4dc] bg-white p-3 shadow-xl">
              <p className="mb-2 text-xs font-bold text-[#52615a]">All {selectedProgramProgress.requirements.length} requirements</p>
              <div className="space-y-1.5">{selectedProgramProgress.requirements.map((item) => <div key={item.name} className={`flex items-center gap-2 text-xs ${item.complete ? "text-[#52615a]" : "font-semibold text-[#746d56]"}`}><span className={`grid size-4 place-items-center rounded-full ${item.complete ? "bg-[#e5efe9] text-[#245e4f]" : "border border-[#b9b39f]"}`}>{item.complete && <Icon name="check" className="size-2.5" />}</span>{item.name}</div>)}</div>
            </div>}
          </article>

          <article className="rounded-2xl border border-[#d9d6c7] bg-[#ebe6d3] p-5">
            <div className="flex justify-between"><div><p className="text-sm font-semibold text-[#6b6b5d]">Next milestone</p><p className="mt-3 text-lg font-semibold">{selectedProgramProgress.nextMilestone}</p><p className="mt-1 text-sm text-[#747467]">Recommended for {program}</p></div><div className="h-fit rounded-xl bg-white px-3 py-2 text-center shadow-sm"><p className="text-[0.65rem] font-bold uppercase text-[#77651e]">Oct</p><p className="text-xl font-semibold">24</p></div></div>
          </article>
        </section>

        <section className="mt-6 overflow-hidden rounded-2xl border border-[#dfe4dc] bg-white shadow-sm">
          <div className="grid gap-6 p-5 md:grid-cols-[1fr_auto] md:items-center md:p-6">
            <div className="flex items-start gap-4">
              <div className="grid size-11 shrink-0 place-items-center rounded-xl bg-[#e1eee8] text-[#005035]"><Icon name="check" className="size-5" /></div>
              <div>
                <div className="flex flex-wrap items-center gap-2"><h2 className="font-semibold">Application submission & document quality</h2>{applicationSubmitted && <span className="rounded-full bg-[#e3eee8] px-2 py-0.5 text-[0.65rem] font-bold text-[#28604f]">SUBMITTED</span>}</div>
                <p className="mt-1 text-sm text-[#718079]">{applicationRecommendations[program]}</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {applicationDocs.map((document) => <span key={document.id} className={`rounded-full px-2.5 py-1 text-[0.65rem] font-bold ${document.score >= 80 ? "bg-[#e5efe9] text-[#245e4f]" : "bg-[#f2e8dc] text-[#8a5d3a]"}`}>{document.name} · {document.score}%</span>)}
                </div>
              </div>
            </div>
            <div className="flex items-center gap-3 md:border-l md:border-[#e1e6e0] md:pl-6">
              <div className="text-right"><p className="text-2xl font-semibold">{readyDocuments}<span className="text-sm text-[#83908a]"> / {applicationDocs.length}</span></p><p className="text-[0.65rem] font-bold uppercase text-[#7a8680]">Documents ready</p></div>
              <button onClick={() => setShowApplication(true)} className="rounded-xl bg-[#005035] px-4 py-2.5 text-sm font-semibold text-white">Review application</button>
            </div>
          </div>
        </section>

        <section id="roadmap" className="roadmap-print scroll-mt-28 mt-6 overflow-hidden rounded-2xl border border-[#dfe4dc] bg-white shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#e5e9e3] px-5 py-5 md:px-6">
            <div><div className="flex items-center gap-2"><h2 className="font-semibold">Your course roadmap</h2><span className="rounded-full bg-[#e5efe9] px-2 py-0.5 text-[0.65rem] font-bold text-[#28604f]">DRAG & DROP</span></div><p className="mt-1 text-xs text-[#7b8781]">Drag a course card into another term to adjust your plan</p></div>
            <button onClick={() => setShowCatalog(true)} className="flex items-center gap-2 rounded-xl bg-[#005035] px-4 py-2.5 text-sm font-semibold text-white shadow-sm"><Icon name="book" className="size-4" />Browse course catalog</button>
          </div>
          <div className="grid gap-px bg-[#e2e7e1] lg:grid-cols-3">
            {(Object.keys(termLabels) as TermKey[]).map((term) => {
              const credits = terms[term].reduce((total, course) => total + course.credits, 0);
              return <div key={term} onDragOver={(event) => { event.preventDefault(); setDragOver(term); }} onDragLeave={() => setDragOver(null)} onDrop={(event) => handleDrop(event, term)} className={`min-h-72 p-5 transition-colors md:p-6 ${dragOver === term ? "bg-[#e8f1ec]" : "bg-white"}`}>
                <div className="mb-4 flex items-center justify-between"><div><p className="font-semibold">{termLabels[term]}</p><p className="text-xs text-[#86918c]">{credits} credits planned</p></div><Icon name="calendar" className="size-4 text-[#8a9690]" /></div>
                <div className="space-y-2.5">
                  {terms[term].map((course) => <div key={course.code} draggable onDragStart={(event) => { event.dataTransfer.setData("text/plain", `${term}:${course.code}`); event.dataTransfer.effectAllowed = "move"; }} className="group flex cursor-grab items-center gap-3 rounded-xl border border-[#e0e5df] bg-white p-3 shadow-sm transition hover:border-[#a8b8ae] hover:shadow active:cursor-grabbing">
                    <Icon name="grip" className="size-4 shrink-0 text-[#a1aaa5]" /><div className="grid size-10 shrink-0 place-items-center rounded-lg bg-[#e1eee8] text-[0.6rem] font-bold text-[#005035]">{course.code.split(" ")[0]}</div><div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold">{course.code}</p><p className="truncate text-xs text-[#7d8983]">{course.name} · {course.credits} cr</p></div><button onClick={() => removeCourseFromRoadmap(term, course)} onMouseDown={(event) => event.stopPropagation()} className="grid size-8 shrink-0 place-items-center rounded-lg text-[#87918d] opacity-70 transition hover:bg-[#f3e6e2] hover:text-[#8a493a] group-hover:opacity-100" aria-label={`Remove ${course.code} from ${termLabels[term]}`}><Icon name="x" className="size-3.5" /></button>
                  </div>)}
                  {terms[term].length === 0 && <div className="grid min-h-32 place-items-center rounded-xl border border-dashed border-[#c9d3cc] text-center"><div><Icon name="plus" className="mx-auto size-5 text-[#83908a]" /><p className="mt-2 text-xs font-semibold text-[#738079]">Drop a course here</p></div></div>}
                </div>
              </div>;
            })}
          </div>
        </section>

        <section className="mt-6 grid gap-4 md:grid-cols-2">
          <article className="rounded-2xl border border-[#dfe4dc] bg-white p-5"><div className="flex items-center justify-between"><div><p className="text-sm font-semibold">Your course database</p><p className="mt-1 text-xs text-[#7d8983]">{savedCourses.length} courses saved for future planning</p></div><button onClick={() => setShowCatalog(true)} className="text-xs font-bold text-[#005035]">Open catalog</button></div><div className="mt-4 flex flex-wrap gap-2">{savedCourses.length ? savedCourses.map((course) => <span key={course.code} className="flex items-center gap-2 rounded-lg bg-[#eef2ee] py-1.5 pl-3 pr-1.5 text-xs font-semibold">{course.code}<button onClick={() => unsaveCourse(course)} className="grid size-6 place-items-center rounded-md text-[#738079] transition hover:bg-[#f3e1dc] hover:text-[#8a493a]" aria-label={`Unsave ${course.code}`} title={`Unsave ${course.code}`}><Icon name="x" className="size-3" /></button></span>) : <p className="text-sm text-[#7d8983]">Add courses from the catalog to build your reusable list.</p>}</div></article>
          <article className="relative overflow-hidden rounded-2xl bg-[#d9d1b2] p-5"><div className="relative z-10 max-w-[80%]"><p className="text-xs font-bold uppercase tracking-wider text-[#665c32]">Planning tip</p><p className="mt-2 font-serif text-xl leading-snug">Keep interesting electives in your course database, then add them to a future term when you’re ready.</p></div><div className="absolute -bottom-10 -right-10 size-36 rounded-full border-[1.7rem] border-white/25" /></article>
        </section>
      </main>

      {showCatalog && <div className="fixed inset-0 z-50 grid place-items-center bg-[#092c22]/50 p-4 backdrop-blur-sm" onMouseDown={() => setShowCatalog(false)}>
        <div className="max-h-[88vh] w-full max-w-3xl overflow-hidden rounded-3xl bg-white shadow-2xl" onMouseDown={(event) => event.stopPropagation()}>
          <div className="border-b border-[#e2e7e1] p-6"><div className="flex items-start justify-between"><div><p className="text-xs font-bold uppercase tracking-wider text-[#397263]">Graduate requirement catalog</p><h2 className="mt-1 text-2xl font-semibold">Build your course roadmap</h2><p className="mt-1 text-sm text-[#748079]">Browse required core courses and approved core choices for the three graduate programs.</p></div><button onClick={() => setShowCatalog(false)} className="grid size-9 place-items-center rounded-xl bg-[#eef1ed]" aria-label="Close catalog"><Icon name="x" className="size-4" /></button></div>
            <label className="mt-5 flex items-center gap-3 rounded-xl border border-[#d6ddd7] bg-[#f7f9f6] px-4 py-3"><Icon name="search" className="size-4 text-[#748079]" /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search by course, program, or requirement area" className="w-full bg-transparent text-sm outline-none placeholder:text-[#929b96]" /></label>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <label className="rounded-xl border border-[#d6ddd7] bg-white px-3 py-2"><span className="block text-[0.6rem] font-bold uppercase tracking-wider text-[#7d8983]">Program</span><select value={catalogProgram} onChange={(event) => setCatalogProgram(event.target.value)} className="mt-0.5 w-full bg-transparent text-xs font-semibold outline-none"><option>All programs</option><option>M.S. Computer Science</option><option>M.S. Data Science and Business Analytics</option><option>M.S. Information Technology</option></select></label>
              <label className="rounded-xl border border-[#d6ddd7] bg-white px-3 py-2"><span className="block text-[0.6rem] font-bold uppercase tracking-wider text-[#7d8983]">Add courses to</span><select value={catalogTerm} onChange={(event) => setCatalogTerm(event.target.value as TermKey)} className="mt-0.5 w-full bg-transparent text-xs font-semibold outline-none">{(Object.keys(termLabels) as TermKey[]).map((term) => <option key={term} value={term}>{termLabels[term]}</option>)}</select></label>
            </div>
          </div>
          <div className="max-h-[55vh] overflow-y-auto p-4 md:p-6"><div className="space-y-2">{filteredCatalog.map((course) => {
            const saved = savedCourses.some((item) => item.code === course.code);
            const planned = (Object.keys(terms) as TermKey[]).some((term) => terms[term].some((item) => item.code === course.code));
            return <div key={course.code} className="flex flex-col gap-4 rounded-xl border border-[#e1e6e0] p-4 sm:flex-row sm:items-center"><div className="grid size-11 shrink-0 place-items-center rounded-xl bg-[#e1eee8] text-[0.65rem] font-bold text-[#005035]">{course.code.split(" ")[0]}</div><div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2"><p className="text-sm font-semibold">{course.code} · {course.name}</p><span className="rounded bg-[#f0f2ee] px-1.5 py-0.5 text-[0.6rem] font-bold text-[#6c7771]">{course.area}</span></div><p className="mt-1 text-xs text-[#7d8983]">{course.program} · {course.credits} credit hours</p></div><div className="flex shrink-0 gap-2"><button disabled={saved} onClick={() => saveCourse(course)} className={`rounded-lg border px-3 py-2 text-xs font-bold ${saved ? "border-[#d5e0d9] bg-[#f3f7f4] text-[#397263]" : "border-[#ccd5ce] text-[#52615a]"}`}>{saved ? "Saved" : "Save"}</button><button onClick={() => addCourseToRoadmap(course)} className={`flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-bold ${planned ? "bg-[#e4eee8] text-[#397263]" : "bg-[#005035] text-white"}`}><Icon name={planned ? "check" : "plus"} className="size-3.5" />{planned ? "Already planned" : "Add to roadmap"}</button></div></div>;
          })}{filteredCatalog.length === 0 && <div className="py-12 text-center"><p className="text-sm font-semibold text-[#52615a]">No matching requirement courses</p><p className="mt-1 text-xs text-[#87918d]">Try another search or program filter.</p></div>}</div></div>
        </div>
      </div>}

      {showPrograms && <div className="fixed inset-0 z-50 grid place-items-center bg-[#092c22]/50 p-4 backdrop-blur-sm" onMouseDown={() => setShowPrograms(false)}>
        <div className="max-h-[88vh] w-full max-w-3xl overflow-hidden rounded-3xl bg-white shadow-2xl" onMouseDown={(event) => event.stopPropagation()}>
          <div className="flex items-start justify-between border-b border-[#e2e7e1] p-6">
            <div><p className="text-xs font-bold uppercase tracking-wider text-[#397263]">Graduate programs</p><h2 className="mt-1 text-2xl font-semibold">Choose your target program</h2><p className="mt-1 text-sm text-[#748079]">Compare options and update the requirements tracked on your dashboard.</p></div>
            <button onClick={() => setShowPrograms(false)} className="grid size-9 place-items-center rounded-xl bg-[#eef1ed]" aria-label="Close programs"><Icon name="x" className="size-4" /></button>
          </div>
          <div className="max-h-[62vh] space-y-3 overflow-y-auto p-6">
            {[
              { name: "M.S. Computer Science", college: "College of Computing and Informatics", detail: "30 credits with one course from each of four core groups, plus concentration or elective study and a capstone.", credits: 30 },
              { name: "M.S. Data Science and Business Analytics", college: "School of Data Science", detail: "33 credits: 18 required core credits, 12 elective credits, and a 3-credit internship or practicum.", credits: 33 },
              { name: "M.S. Information Technology", college: "College of Computing and Informatics", detail: "30 credits: 15 core credits, 9 concentration credits, 6 elective credits, and a culminating experience.", credits: 30 },
            ].map((item) => {
              const selected = program === item.name;
              return <article key={item.name} className={`rounded-2xl border p-5 transition ${selected ? "border-[#7eaa99] bg-[#f0f6f2]" : "border-[#dfe4dc]"}`}>
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
                  <div className="grid size-12 shrink-0 place-items-center rounded-xl bg-[#e1eee8] font-serif text-lg font-bold text-[#005035]">MS</div>
                  <div className="min-w-0 flex-1"><p className="font-semibold">{item.name}</p><p className="mt-1 text-xs font-semibold text-[#397263]">{item.college} · {item.credits} credits</p><p className="mt-2 text-sm leading-5 text-[#718079]">{item.detail}</p></div>
                  <button onClick={() => chooseProgram(item.name)} className={`shrink-0 rounded-xl px-4 py-2.5 text-sm font-semibold ${selected ? "border border-[#b8c9c0] bg-white text-[#005035]" : "bg-[#005035] text-white"}`}>{selected ? "Keep selected" : "Select program"}</button>
                </div>
              </article>;
            })}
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
            <div><p className="text-xs font-bold uppercase tracking-wider text-[#397263]">Application center · {program}</p><h2 className="mt-1 text-2xl font-semibold">Review your documents</h2><p className="mt-1 text-sm text-[#748079]">{applicationRecommendations[program]}</p></div>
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
            <div><p className="text-sm font-semibold">{readyDocuments} of {applicationDocs.length} documents ready</p><p className="text-xs text-[#7d8983]">{readyDocuments === applicationDocs.length ? "Your application is ready to submit." : "Replace documents that need review before submitting."}</p></div>
            <button disabled={readyDocuments < applicationDocs.length || applicationSubmitted} onClick={() => { setApplicationSubmitted(true); notify("Application submitted successfully"); }} className={`rounded-xl px-5 py-2.5 text-sm font-semibold ${readyDocuments === applicationDocs.length && !applicationSubmitted ? "bg-[#005035] text-white" : "cursor-not-allowed bg-[#dfe4df] text-[#8a948f]"}`}>{applicationSubmitted ? "Application submitted" : "Submit application"}</button>
          </div>
        </div>
      </div>}

      {notice && <div className="fixed bottom-6 left-1/2 z-[60] -translate-x-1/2 rounded-xl bg-[#003e2a] px-4 py-3 text-sm font-semibold text-white shadow-xl">{notice}</div>}
    </div>
  );
}
