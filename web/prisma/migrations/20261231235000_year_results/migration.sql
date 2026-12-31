-- CreateEnum
CREATE TYPE "year_outcome" AS ENUM ('PASSED', 'REPEAT');

-- CreateTable
CREATE TABLE "year_results" (
    "id" SERIAL NOT NULL,
    "year_id" INTEGER NOT NULL,
    "user_id" INTEGER NOT NULL,
    "level_id" INTEGER NOT NULL,
    "percent" DOUBLE PRECISION,
    "outcome" "year_outcome" NOT NULL,
    "next_level_id" INTEGER,
    "decided_by_id" INTEGER,
    "decided_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "year_results_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "year_results_level_id_year_id_idx" ON "year_results"("level_id", "year_id");

-- CreateIndex
CREATE UNIQUE INDEX "year_results_year_id_user_id_key" ON "year_results"("year_id", "user_id");

-- AddForeignKey
ALTER TABLE "year_results" ADD CONSTRAINT "year_results_year_id_fkey" FOREIGN KEY ("year_id") REFERENCES "academic_years"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "year_results" ADD CONSTRAINT "year_results_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "year_results" ADD CONSTRAINT "year_results_level_id_fkey" FOREIGN KEY ("level_id") REFERENCES "levels"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "year_results" ADD CONSTRAINT "year_results_next_level_id_fkey" FOREIGN KEY ("next_level_id") REFERENCES "levels"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "year_results" ADD CONSTRAINT "year_results_decided_by_id_fkey" FOREIGN KEY ("decided_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
