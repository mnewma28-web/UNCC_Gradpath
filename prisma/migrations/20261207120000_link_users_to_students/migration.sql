-- Add a nullable relation so existing accounts remain unlinked until their
-- first authenticated student-data request.
ALTER TABLE "User" ADD COLUMN "studentId" TEXT REFERENCES "Student" ("id") ON DELETE SET NULL ON UPDATE CASCADE;

CREATE UNIQUE INDEX "User_studentId_key" ON "User"("studentId");
