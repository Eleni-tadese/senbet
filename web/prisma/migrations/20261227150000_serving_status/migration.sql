-- CreateEnum
CREATE TYPE "serving_status" AS ENUM ('REQUESTED', 'SERVING', 'DECLINED', 'LEFT');

-- AlterTable
ALTER TABLE "department_members" ADD COLUMN     "note" VARCHAR(300),
ADD COLUMN     "status" "serving_status" NOT NULL DEFAULT 'SERVING';
