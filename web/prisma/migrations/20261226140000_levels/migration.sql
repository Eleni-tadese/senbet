-- CreateEnum
CREATE TYPE "level_kind" AS ENUM ('PRESCHOOL', 'GRADE', 'COURSE');

-- AlterTable
ALTER TABLE "member_profiles" ADD COLUMN     "level_id" INTEGER;

-- CreateTable
CREATE TABLE "levels" (
    "id" SERIAL NOT NULL,
    "name" VARCHAR(60) NOT NULL,
    "name_am" VARCHAR(60),
    "kind" "level_kind" NOT NULL DEFAULT 'GRADE',
    "position" INTEGER NOT NULL DEFAULT 0,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "levels_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "levels_name_key" ON "levels"("name");

-- AddForeignKey
ALTER TABLE "member_profiles" ADD CONSTRAINT "member_profiles_level_id_fkey" FOREIGN KEY ("level_id") REFERENCES "levels"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- The starting list: pre-school (two classes) and grades 1-12 of the national curriculum.
-- The school can rename them, switch them off, or add its own (for example the older step courses).
INSERT INTO "levels" ("name", "name_am", "kind", "position") VALUES
  ('Pre-school A', 'ቅድመ መደበኛ ሀ', 'PRESCHOOL', 1),
  ('Pre-school B', 'ቅድመ መደበኛ ለ', 'PRESCHOOL', 2),
  ('Grade 1', '1ኛ ክፍል', 'GRADE', 11),
  ('Grade 2', '2ኛ ክፍል', 'GRADE', 12),
  ('Grade 3', '3ኛ ክፍል', 'GRADE', 13),
  ('Grade 4', '4ኛ ክፍል', 'GRADE', 14),
  ('Grade 5', '5ኛ ክፍል', 'GRADE', 15),
  ('Grade 6', '6ኛ ክፍል', 'GRADE', 16),
  ('Grade 7', '7ኛ ክፍል', 'GRADE', 17),
  ('Grade 8', '8ኛ ክፍል', 'GRADE', 18),
  ('Grade 9', '9ኛ ክፍል', 'GRADE', 19),
  ('Grade 10', '10ኛ ክፍል', 'GRADE', 20),
  ('Grade 11', '11ኛ ክፍል', 'GRADE', 21),
  ('Grade 12', '12ኛ ክፍል', 'GRADE', 22);
