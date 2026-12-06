import { useState, type DragEvent } from "react";

type TermKey = "fall" | "spring" | "summer";
type Course = { code: string; name: string; credits: number; area: string; program: string };
export type PersistedPlan = { program: string; terms: Record<TermKey, string[]>; savedCourses: string[] };

const termLabels: Record<TermKey, string> = {
  fall: "Fall 2026",
  spring: "Spring 2027",
  summer: "Summer 2027",
};
const termKeys: TermKey[] = ["fall", "spring", "summer"];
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

function getCourse(code: string): Course | undefined {
  return catalog.find((course) => course.code === code);
}

export default function CoursePlanner({
  plan,
  onChange,
  onNotify,
}: {
  plan: PersistedPlan;
  onChange: (plan: PersistedPlan) => void;
  onNotify: (message: string) => void;
}) {
  const [search, setSearch] = useState("");
  const [catalogProgram, setCatalogProgram] = useState("All programs");
  const [catalogTerm, setCatalogTerm] = useState<TermKey>("fall");
  const [dragOver, setDragOver] = useState<TermKey | null>(null);

  const filteredCatalog = catalog.filter((course) =>
    (catalogProgram === "All programs" || course.program === catalogProgram) &&
    `${course.code} ${course.name} ${course.area} ${course.program}`.toLowerCase().includes(search.trim().toLowerCase()),
  );
  const updateTerms = (terms: PersistedPlan["terms"], savedCourses = plan.savedCourses) => {
    onChange({ ...plan, terms, savedCourses });
  };
  const addToTerm = (course: Course) => {
    const alreadyPlanned = termKeys.find((term) => plan.terms[term].includes(course.code));
    if (alreadyPlanned) {
      onNotify(`${course.code} is already planned for ${termLabels[alreadyPlanned]}`);
      return;
    }
    updateTerms(
      { ...plan.terms, [catalogTerm]: [...plan.terms[catalogTerm], course.code] },
      plan.savedCourses.includes(course.code) ? plan.savedCourses : [...plan.savedCourses, course.code],
    );
    onNotify(`${course.code} added to ${termLabels[catalogTerm]}`);
  };
  const removeFromTerm = (term: TermKey, courseCode: string) => {
    updateTerms({ ...plan.terms, [term]: plan.terms[term].filter((code) => code !== courseCode) });
    onNotify(`${courseCode} removed from ${termLabels[term]}`);
  };
  const handleDrop = (event: DragEvent<HTMLDivElement>, destination: TermKey) => {
    event.preventDefault();
    setDragOver(null);
    const [source, code] = event.dataTransfer.getData("text/plain").split(":");
    if (!termKeys.includes(source as TermKey) || !code || source === destination || !plan.terms[source as TermKey].includes(code)) return;
    updateTerms({
      ...plan.terms,
      [source as TermKey]: plan.terms[source as TermKey].filter((item) => item !== code),
      [destination]: [...plan.terms[destination], code],
    });
    onNotify(`${code} moved to ${termLabels[destination]}`);
  };
  const removeSavedCourse = (code: string) => {
    updateTerms(plan.terms, plan.savedCourses.filter((savedCode) => savedCode !== code));
    onNotify(`${code} removed from saved courses`);
  };

  return (
    <section id="roadmap" className="scroll-mt-28 mt-6 overflow-hidden rounded-2xl border border-[#dfe4dc] bg-white shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#e5e9e3] px-5 py-5 md:px-6">
        <div>
          <div className="flex items-center gap-2"><h2 className="font-semibold">Your course roadmap</h2><span className="rounded-full bg-[#e5efe9] px-2 py-0.5 text-[0.65rem] font-bold text-[#28604f]">DRAG & DROP</span></div>
          <p className="mt-1 text-xs text-[#7b8781]">Plan courses by term. Changes are saved to your Gradpath account.</p>
        </div>
        <button onClick={() => document.getElementById("course-catalog")?.scrollIntoView({ behavior: "smooth", block: "center" })} className="rounded-xl bg-[#005035] px-4 py-2.5 text-sm font-semibold text-white">Browse course catalog</button>
      </div>
      <div className="grid gap-px bg-[#e2e7e1] lg:grid-cols-3">
        {termKeys.map((term) => {
          const courses = plan.terms[term].map(getCourse).filter((course): course is Course => course !== undefined);
          const credits = courses.reduce((total, course) => total + course.credits, 0);
          return (
            <div key={term} onDragOver={(event) => { event.preventDefault(); setDragOver(term); }} onDragLeave={() => setDragOver(null)} onDrop={(event) => handleDrop(event, term)} className={`min-h-56 p-5 transition-colors md:p-6 ${dragOver === term ? "bg-[#e8f1ec]" : "bg-white"}`}>
              <div className="mb-4 flex items-center justify-between"><div><p className="font-semibold">{termLabels[term]}</p><p className="text-xs text-[#86918c]">{credits} credits planned</p></div><span aria-hidden="true">▦</span></div>
              <div className="space-y-2.5">
                {courses.map((course) => (
                  <div key={course.code} draggable onDragStart={(event) => { event.dataTransfer.setData("text/plain", `${term}:${course.code}`); event.dataTransfer.effectAllowed = "move"; }} className="flex cursor-grab items-start gap-3 rounded-xl border border-[#e0e5df] bg-white p-3 shadow-sm">
                    <div className="min-w-0 flex-1"><p className="text-sm font-semibold">{course.code} · {course.name}</p><p className="mt-1 text-xs text-[#7d8983]">{course.credits} credits · {course.area}</p></div>
                    <button onClick={() => removeFromTerm(term, course.code)} className="text-xs font-semibold text-[#748079] underline" aria-label={`Remove ${course.code} from ${termLabels[term]}`}>Remove</button>
                  </div>
                ))}
                {courses.length === 0 && <p className="rounded-xl border border-dashed border-[#d9e0da] p-4 text-center text-xs text-[#8a9690]">Add a course from the catalog or drag one here.</p>}
              </div>
            </div>
          );
        })}
      </div>
      <div id="course-catalog" className="grid gap-6 border-t border-[#e5e9e3] p-5 md:p-6 lg:grid-cols-[1.4fr_0.8fr]">
        <div>
          <h3 className="font-semibold">Course catalog</h3>
          <p className="mt-1 text-xs text-[#7b8781]">Browse courses and add them to a planned term.</p>
          <div className="mt-4 grid gap-3 sm:grid-cols-[1fr_auto_auto]">
            <input value={search} onChange={(event) => setSearch(event.target.value)} aria-label="Search courses" placeholder="Search courses or requirements" className="min-w-0 rounded-xl border border-[#d6ddd7] px-3 py-2.5 text-sm outline-none focus:border-[#397263]" />
            <select value={catalogProgram} onChange={(event) => setCatalogProgram(event.target.value)} aria-label="Filter by program" className="rounded-xl border border-[#d6ddd7] bg-white px-3 py-2.5 text-sm">
              <option>All programs</option>
              {[...new Set(catalog.map((course) => course.program))].map((program) => <option key={program}>{program}</option>)}
            </select>
            <select value={catalogTerm} onChange={(event) => setCatalogTerm(event.target.value as TermKey)} aria-label="Term to add courses to" className="rounded-xl border border-[#d6ddd7] bg-white px-3 py-2.5 text-sm">
              {termKeys.map((term) => <option key={term} value={term}>{termLabels[term]}</option>)}
            </select>
          </div>
          <div className="mt-4 max-h-80 space-y-2 overflow-y-auto">
            {filteredCatalog.map((course) => {
              const isPlanned = termKeys.some((term) => plan.terms[term].includes(course.code));
              const isSaved = plan.savedCourses.includes(course.code);
              return (
                <article key={course.code} className="flex flex-wrap items-center gap-3 rounded-xl border border-[#e0e5df] p-3">
                  <div className="min-w-0 flex-1"><p className="text-sm font-semibold">{course.code} · {course.name}</p><p className="mt-1 text-xs text-[#7d8983]">{course.program} · {course.area} · {course.credits} credits</p></div>
                  <button disabled={isPlanned} onClick={() => addToTerm(course)} className="rounded-lg bg-[#005035] px-3 py-2 text-xs font-semibold text-white disabled:cursor-not-allowed disabled:bg-[#dfe4df] disabled:text-[#69756f]">{isPlanned ? "Planned" : "Add to term"}</button>
                  {!isSaved && <button onClick={() => updateTerms(plan.terms, [...plan.savedCourses, course.code])} className="rounded-lg border border-[#b8c9c0] px-3 py-2 text-xs font-semibold text-[#005035]">Save course</button>}
                </article>
              );
            })}
            {filteredCatalog.length === 0 && <p className="rounded-xl bg-[#f7f9f6] p-4 text-sm text-[#748079]">No courses match your search.</p>}
          </div>
        </div>
        <aside>
          <h3 className="font-semibold">Saved courses <span className="text-sm font-normal text-[#7b8781]">({plan.savedCourses.length})</span></h3>
          <p className="mt-1 text-xs text-[#7b8781]">Your saved catalog selections are part of your account plan.</p>
          <div className="mt-4 space-y-2">
            {plan.savedCourses.map((code) => {
              const course = getCourse(code);
              return <div key={code} className="flex items-center gap-3 rounded-xl border border-[#e0e5df] p-3">
                <div className="min-w-0 flex-1"><p className="text-sm font-semibold">{code}</p><p className="truncate text-xs text-[#7d8983]">{course?.name ?? "Saved course"}</p></div>
                <button onClick={() => removeSavedCourse(code)} aria-label={`Remove ${code} from saved courses`} className="text-xs font-semibold text-[#748079] underline">Remove</button>
              </div>;
            })}
            {plan.savedCourses.length === 0 && <p className="rounded-xl border border-dashed border-[#d9e0da] p-4 text-center text-xs text-[#8a9690]">Save a course to find it here.</p>}
          </div>
        </aside>
      </div>
    </section>
  );
}
