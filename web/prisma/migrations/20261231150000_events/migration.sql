-- CreateEnum
CREATE TYPE "event_kind" AS ENUM ('FEAST', 'TRIP', 'CONFERENCE', 'TRAINING', 'ANNUAL_DAY', 'ASSEMBLY', 'OTHER');

-- CreateEnum
CREATE TYPE "event_status" AS ENUM ('DRAFT', 'PUBLISHED', 'CANCELLED');

-- CreateTable
CREATE TABLE "events" (
    "id" SERIAL NOT NULL,
    "title" VARCHAR(200) NOT NULL,
    "title_am" VARCHAR(200),
    "kind" "event_kind" NOT NULL DEFAULT 'OTHER',
    "description" TEXT,
    "place" VARCHAR(200),
    "starts_at" TIMESTAMPTZ(6) NOT NULL,
    "ends_at" TIMESTAMPTZ(6),
    "department_id" INTEGER,
    "is_overnight" BOOLEAN NOT NULL DEFAULT false,
    "permission_ref" VARCHAR(100),
    "status" "event_status" NOT NULL DEFAULT 'DRAFT',
    "created_by_id" INTEGER,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "events_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "events_starts_at_idx" ON "events"("starts_at");

-- AddForeignKey
ALTER TABLE "events" ADD CONSTRAINT "events_department_id_fkey" FOREIGN KEY ("department_id") REFERENCES "service_departments"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "events" ADD CONSTRAINT "events_created_by_id_fkey" FOREIGN KEY ("created_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
