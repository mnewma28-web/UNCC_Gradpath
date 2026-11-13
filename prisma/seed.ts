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
    const program = await prisma.program.upsert({
      where: { name: programData.name },
      update: { college: programData.college },
      create: { name: programData.name, college: programData.college },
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
