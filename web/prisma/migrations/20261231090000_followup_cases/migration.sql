-- CreateEnum
CREATE TYPE "followup_status" AS ENUM ('OPEN', 'RETURNED', 'INACTIVE', 'LEFT');

-- CreateEnum
CREATE TYPE "followup_reason" AS ENUM ('SCHOOL', 'WORK', 'MOVED', 'FAMILY', 'HEALTH', 'MONEY', 'SPIRITUAL', 'OTHER', 'UNKNOWN');

-- CreateEnum
CREATE TYPE "followup_action_kind" AS ENUM ('CALL', 'HOME_VISIT', 'CHURCH_TALK', 'COUNSELLING', 'FAMILY_TALK', 'REFERRAL');

-- CreateTable
CREATE TABLE "followup_cases" (
    "id" SERIAL NOT NULL,
    "user_id" INTEGER NOT NULL,
    "status" "followup_status" NOT NULL DEFAULT 'OPEN',
    "reason" "followup_reason" NOT NULL DEFAULT 'UNKNOWN',
    "status_before" "member_status" NOT NULL,
    "assigned_to_id" INTEGER,
    "opened_by_id" INTEGER,
    "opened_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "closed_by_id" INTEGER,
    "closed_at" TIMESTAMPTZ(6),
    "closing_note" TEXT,

    CONSTRAINT "followup_cases_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "followup_actions" (
    "id" SERIAL NOT NULL,
    "case_id" INTEGER NOT NULL,
    "kind" "followup_action_kind" NOT NULL,
    "date" DATE NOT NULL,
    "reached" BOOLEAN NOT NULL DEFAULT false,
    "note" TEXT,
    "recorded_by_id" INTEGER,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "followup_actions_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "followup_cases_user_id_idx" ON "followup_cases"("user_id");

-- CreateIndex
CREATE INDEX "followup_cases_status_idx" ON "followup_cases"("status");

-- CreateIndex
CREATE INDEX "followup_actions_case_id_idx" ON "followup_actions"("case_id");

-- AddForeignKey
ALTER TABLE "followup_cases" ADD CONSTRAINT "followup_cases_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "followup_cases" ADD CONSTRAINT "followup_cases_assigned_to_id_fkey" FOREIGN KEY ("assigned_to_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "followup_cases" ADD CONSTRAINT "followup_cases_opened_by_id_fkey" FOREIGN KEY ("opened_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "followup_cases" ADD CONSTRAINT "followup_cases_closed_by_id_fkey" FOREIGN KEY ("closed_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "followup_actions" ADD CONSTRAINT "followup_actions_case_id_fkey" FOREIGN KEY ("case_id") REFERENCES "followup_cases"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "followup_actions" ADD CONSTRAINT "followup_actions_recorded_by_id_fkey" FOREIGN KEY ("recorded_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- A member has at most one open follow-up case at a time.
CREATE UNIQUE INDEX "followup_cases_one_open" ON "followup_cases" ("user_id") WHERE "status" = 'OPEN';
