-- CreateTable
CREATE TABLE "teaching_assignments" (
    "id" SERIAL NOT NULL,
    "year_id" INTEGER NOT NULL,
    "level_id" INTEGER NOT NULL,
    "subject_id" INTEGER,
    "teacher_id" INTEGER NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "teaching_assignments_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "teaching_assignments_year_id_level_id_idx" ON "teaching_assignments"("year_id", "level_id");

-- CreateIndex
CREATE INDEX "teaching_assignments_teacher_id_idx" ON "teaching_assignments"("teacher_id");

-- AddForeignKey
ALTER TABLE "teaching_assignments" ADD CONSTRAINT "teaching_assignments_year_id_fkey" FOREIGN KEY ("year_id") REFERENCES "academic_years"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "teaching_assignments" ADD CONSTRAINT "teaching_assignments_level_id_fkey" FOREIGN KEY ("level_id") REFERENCES "levels"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "teaching_assignments" ADD CONSTRAINT "teaching_assignments_subject_id_fkey" FOREIGN KEY ("subject_id") REFERENCES "subjects"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "teaching_assignments" ADD CONSTRAINT "teaching_assignments_teacher_id_fkey" FOREIGN KEY ("teacher_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- The same person cannot be given the same level and subject twice in one year.
-- (Two indexes, because "no subject" is an empty value and empty values never count as equal.)
CREATE UNIQUE INDEX "teaching_once_with_subject" ON "teaching_assignments" ("year_id", "level_id", "subject_id", "teacher_id") WHERE "subject_id" IS NOT NULL;
CREATE UNIQUE INDEX "teaching_once_whole_level" ON "teaching_assignments" ("year_id", "level_id", "teacher_id") WHERE "subject_id" IS NULL;
