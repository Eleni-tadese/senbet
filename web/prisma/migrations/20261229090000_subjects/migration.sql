-- CreateTable
CREATE TABLE "subjects" (
    "id" SERIAL NOT NULL,
    "name" VARCHAR(100) NOT NULL,
    "name_am" VARCHAR(100),
    "position" INTEGER NOT NULL DEFAULT 0,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "subjects_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "level_subjects" (
    "level_id" INTEGER NOT NULL,
    "subject_id" INTEGER NOT NULL,

    CONSTRAINT "level_subjects_pkey" PRIMARY KEY ("level_id","subject_id")
);

-- CreateIndex
CREATE UNIQUE INDEX "subjects_name_key" ON "subjects"("name");

-- AddForeignKey
ALTER TABLE "level_subjects" ADD CONSTRAINT "level_subjects_level_id_fkey" FOREIGN KEY ("level_id") REFERENCES "levels"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "level_subjects" ADD CONSTRAINT "level_subjects_subject_id_fkey" FOREIGN KEY ("subject_id") REFERENCES "subjects"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- The subject areas of the national curriculum (section 5.2 of the documentation).
INSERT INTO "subjects" ("name", "name_am", "position") VALUES
  ('Basic faith (dogma)', 'መሠረተ ሃይማኖት', 1),
  ('Holy scripture study', 'የቅዱሳት መጻሕፍት ጥናት', 2),
  ('Christian ethics', 'ክርስቲያናዊ ሥነ ምግባር', 3),
  ('Church order', 'ሥርዓተ ቤተ ክርስቲያን', 4),
  ('Church history', 'የቤተ ክርስቲያን ታሪክ', 5),
  ('Ge''ez', 'ግእዝ', 6),
  ('Chant and hymn', 'ዜማና መዝሙር', 7),
  ('Arts and life skills', 'ሥነ ጥበብና የሕይወት ክህሎት', 8);

-- Every subject is taught in every grade (not in pre-school), except that church history starts in grade 2.
-- The school changes this on the Subjects page.
INSERT INTO "level_subjects" ("level_id", "subject_id")
SELECT l."id", s."id" FROM "levels" l CROSS JOIN "subjects" s
WHERE l."kind" = 'GRADE' AND NOT (s."name" = 'Church history' AND l."name" = 'Grade 1');
