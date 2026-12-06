import "dotenv/config";
import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";
import { PrismaClient } from "../server/src/generated/prisma/client.js";

const adapter = new PrismaBetterSqlite3({
  url: process.env.DATABASE_URL ?? "file:./prisma/dev.db",
});
const prisma = new PrismaClient({ adapter });

const programs = [
  {
    name: "M.S. Computer Science",
    college: "College of Computing and Informatics",
    creditHours: 30,
    sourceUrl: "https://academics.charlotte.edu/program/computer-science-m-s-on-campus/",
    admissionRequirements: [
      { category: "Academic record", description: "Bachelor's degree; a 3.0 minimum undergraduate GPA and 3.0 Junior/Senior GPA." },
      { category: "Application materials", description: "Three reference letters and a statement of purpose." },
      { category: "International applicants", description: "TOEFL, IELTS, or Duolingo scores are required when applicable." },
      { category: "GRE", description: "Optional; applicants with an undergraduate degree earned outside the U.S. may submit scores for holistic review." },
      { category: "Background", description: "A computer science bachelor's degree is desired. Relevant professional experience may substitute for some subject-area requirements, subject to program review." },
    ],
    prerequisites: [
      "Calculus (6 credit hours)",
      "Linear algebra or statistics",
      "Discrete mathematics",
      "Introductory computer science sequence (6 credit hours)",
      "Data structures",
      "Programming languages",
      "Computer architecture or operating systems",
      "Additional computer science coursework",
    ],
    courses: [
      { code: "ITCS 5356", title: "Introduction to Machine Learning", category: "Foundations core" },
      { code: "ITCS 6114", title: "Algorithms and Data Structures", category: "Foundations core" },
      { code: "ITCS 6120", title: "Computer Graphics", category: "AI, robotics, and gaming core" },
      { code: "ITCS 6150", title: "Artificial Intelligence", category: "AI, robotics, and gaming core" },
      { code: "ITCS 6151", title: "Intelligent Robotics", category: "AI, robotics, and gaming core" },
      { code: "ITCS 6156", title: "Machine Learning", category: "AI, robotics, and gaming core" },
      { code: "ITCS 6162", title: "Data Mining", category: "Data science and management core" },
      { code: "ITCS 6141", title: "Computer Systems and Architecture", category: "Software, systems, and networks core" },
      { code: "ITCS 6145", title: "Parallel Computing", category: "Software, systems, and networks core" },
      { code: "ITCS 6166", title: "Computer Communications and Networks", category: "Software, systems, and networks core" },
    ],
  },
  {
    name: "M.S. Data Science and Business Analytics",
    college: "School of Data Science",
    creditHours: 33,
    sourceUrl: "https://academics.charlotte.edu/program/data-science-and-business-analytics-m-s-on-campus/",
    admissionRequirements: [
      { category: "Academic record", description: "Bachelor's degree or equivalent from a regionally accredited institution and a minimum 3.0 GPA on a 4.0 scale." },
      { category: "Application materials", description: "Online graduate application, unofficial transcripts for all college coursework, and three recommendation letters." },
      { category: "Test scores", description: "Official GRE or GMAT scores are required. Waiver eligibility includes a 3.0+ GPA from an accredited U.S. institution or a terminal degree (Ph.D., M.D., or J.D.); confirm current policy with the program." },
      { category: "International applicants", description: "Official TOEFL, IELTS, or Duolingo scores are required when applicable." },
      { category: "Resume/CV", description: "Optional." },
    ],
    prerequisites: [
      "At least one semester of calculus",
      "At least one semester of statistics",
      "Working knowledge of a higher-level procedural language such as Python, C, or Java",
      "Familiarity with computer applications",
    ],
    courses: [
      { code: "DSBA 6160", title: "Database Systems for Data Scientists", category: "Required core" },
      { code: "DSBA 6201", title: "Business Intelligence and Analytics", category: "Required core" },
      { code: "DSBA 5122", title: "Visual Analytics and Storytelling", category: "Required core" },
      { code: "DSBA 6276", title: "Strategic Business Analytics", category: "Required core" },
      { code: "DSBA 6156", title: "Applied Machine Learning", category: "Required core" },
      { code: "DSBA 6211", title: "Advanced Business Analytics", category: "Required core" },
      { code: "DSBA 6390", title: "Data Science Practicum", category: "Capstone option" },
      { code: "DSBA 6400", title: "Internship", category: "Capstone option" },
      { code: "DSBA 6991", title: "Master's Thesis", category: "Capstone option" },
    ],
  },
  {
    name: "M.S. Information Technology",
    college: "College of Computing and Informatics",
    creditHours: 30,
    sourceUrl: "https://academics.charlotte.edu/program/information-technology-m-s-on-campus/",
    admissionRequirements: [
      { category: "Academic record", description: "Unofficial transcripts demonstrating a cumulative undergraduate GPA of at least 3.0 on a 4.0 scale." },
      { category: "Application materials", description: "Statement of purpose, three academic and/or professional recommendations, and a resume/CV." },
      { category: "International applicants", description: "English language proficiency requirements apply; formal transcript evaluation is optional but recommended." },
      { category: "Background", description: "Applicants may substitute relevant computing or IT work experience for specific coursework, subject to program review." },
    ],
    prerequisites: [
      "Data structures",
      "Object-oriented programming in C++, C#, or Java",
      "ITIS 5101 Foundations of Programming and ITIS 5135 Web-based Application Design and Development may satisfy equivalent coursework requirements",
    ],
    courses: [
      { code: "ITIS 5166", title: "Network-Based Application Development", category: "Advanced programming core" },
      { code: "ITIS 5180", title: "Mobile Application Development", category: "Advanced programming core" },
      { code: "ITIS 6120", title: "Applied Databases", category: "Databases core" },
      { code: "ITIS 6162", title: "Knowledge Discovery from Databases", category: "Databases core" },
      { code: "ITIS 6112", title: "Software System Design and Implementation", category: "Software systems design core" },
      { code: "ITIS 6342", title: "Information Technology Project Management", category: "Software systems design core" },
      { code: "ITIS 6177", title: "System Integration", category: "Software systems design core" },
      { code: "ITIS 6200", title: "Principles of Information Security and Privacy", category: "Required core" },
      { code: "ITIS 6300", title: "Principles of Human-Computer Interaction", category: "Required core" },
    ],
  },
];

async function seed() {
  for (const programData of programs) {
    const sourceVerifiedAt = new Date("2026-12-06T00:00:00.000Z");
    const program = await prisma.program.upsert({
      where: { name: programData.name },
      update: {
        college: programData.college,
        creditHours: programData.creditHours,
        sourceUrl: programData.sourceUrl,
        sourceVerifiedAt,
      },
      create: {
        name: programData.name,
        college: programData.college,
        creditHours: programData.creditHours,
        sourceUrl: programData.sourceUrl,
        sourceVerifiedAt,
      },
    });

    await prisma.programAdmissionRequirement.deleteMany({ where: { programId: program.id } });
    await prisma.programAdmissionRequirement.createMany({
      data: programData.admissionRequirements.map((requirement, sortOrder) => ({
        ...requirement,
        programId: program.id,
        sortOrder,
      })),
    });
    await prisma.programPrerequisite.deleteMany({ where: { programId: program.id } });
    await prisma.programPrerequisite.createMany({
      data: programData.prerequisites.map((description, sortOrder) => ({
        programId: program.id,
        description,
        sortOrder,
      })),
    });

    for (const courseData of programData.courses) {
      const course = await prisma.course.upsert({
        where: { code: courseData.code },
        update: { title: courseData.title, credits: 3 },
        create: { code: courseData.code, title: courseData.title, credits: 3 },
      });

      await prisma.programRequirement.upsert({
        where: { programId_courseId: { programId: program.id, courseId: course.id } },
        update: { category: courseData.category },
        create: {
          programId: program.id,
          courseId: course.id,
          category: courseData.category,
        },
      });
    }
  }
}

seed()
  .catch((error: unknown) => {
    console.error("Prisma seed failed", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
