-- CreateEnum
CREATE TYPE "lesson_status" AS ENUM ('PLANNED', 'TAUGHT', 'SKIPPED');

-- CreateTable
CREATE TABLE "lessons" (
    "id" SERIAL NOT NULL,
    "year_id" INTEGER NOT NULL,
    "level_id" INTEGER NOT NULL,
    "subject_id" INTEGER,
    "date" DATE NOT NULL,
    "start_time" VARCHAR(5),
    "topic" VARCHAR(200) NOT NULL,
    "note" TEXT,
    "teacher_id" INTEGER,
    "status" "lesson_status" NOT NULL DEFAULT 'PLANNED',
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "lessons_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "lessons_level_id_date_idx" ON "lessons"("level_id", "date");

-- AddForeignKey
ALTER TABLE "lessons" ADD CONSTRAINT "lessons_year_id_fkey" FOREIGN KEY ("year_id") REFERENCES "academic_years"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "lessons" ADD CONSTRAINT "lessons_level_id_fkey" FOREIGN KEY ("level_id") REFERENCES "levels"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "lessons" ADD CONSTRAINT "lessons_subject_id_fkey" FOREIGN KEY ("subject_id") REFERENCES "subjects"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "lessons" ADD CONSTRAINT "lessons_teacher_id_fkey" FOREIGN KEY ("teacher_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
