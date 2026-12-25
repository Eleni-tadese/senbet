-- CreateTable
CREATE TABLE "academic_years" (
    "id" SERIAL NOT NULL,
    "year" INTEGER NOT NULL,
    "start_date" DATE NOT NULL,
    "end_date" DATE NOT NULL,
    "is_current" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "academic_years_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "academic_years_year_key" ON "academic_years"("year");

-- At most one year can be the current one (the database itself refuses a second).
CREATE UNIQUE INDEX "academic_years_one_current" ON "academic_years" ("is_current") WHERE "is_current";

-- The year we are in: 2019 E.C., from Meskerem 1 (11 September 2026) to Pagume 6 (11 September 2027).
INSERT INTO "academic_years" ("year", "start_date", "end_date", "is_current") VALUES (2019, '2026-09-11', '2027-09-11', true);
