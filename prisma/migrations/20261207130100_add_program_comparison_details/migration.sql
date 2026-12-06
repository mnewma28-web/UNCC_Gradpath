ALTER TABLE "Program" ADD COLUMN "creditHours" INTEGER;
ALTER TABLE "Program" ADD COLUMN "sourceUrl" TEXT;
ALTER TABLE "Program" ADD COLUMN "sourceVerifiedAt" DATETIME;

CREATE TABLE "ProgramAdmissionRequirement" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "programId" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    CONSTRAINT "ProgramAdmissionRequirement_programId_fkey" FOREIGN KEY ("programId") REFERENCES "Program" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE TABLE "ProgramPrerequisite" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "programId" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    CONSTRAINT "ProgramPrerequisite_programId_fkey" FOREIGN KEY ("programId") REFERENCES "Program" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE INDEX "ProgramAdmissionRequirement_programId_sortOrder_idx" ON "ProgramAdmissionRequirement"("programId", "sortOrder");
CREATE INDEX "ProgramPrerequisite_programId_sortOrder_idx" ON "ProgramPrerequisite"("programId", "sortOrder");
