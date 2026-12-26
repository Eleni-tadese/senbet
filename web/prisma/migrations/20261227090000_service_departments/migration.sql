-- CreateTable
CREATE TABLE "service_departments" (
    "id" SERIAL NOT NULL,
    "name" VARCHAR(100) NOT NULL,
    "name_am" VARCHAR(100),
    "summary" VARCHAR(200),
    "description" TEXT,
    "position" INTEGER NOT NULL DEFAULT 0,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "head_id" INTEGER,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "service_departments_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "department_members" (
    "id" SERIAL NOT NULL,
    "department_id" INTEGER NOT NULL,
    "user_id" INTEGER NOT NULL,
    "joined_on" DATE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "left_on" DATE,

    CONSTRAINT "department_members_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "service_departments_name_key" ON "service_departments"("name");

-- CreateIndex
CREATE UNIQUE INDEX "department_members_department_id_user_id_key" ON "department_members"("department_id", "user_id");

-- AddForeignKey
ALTER TABLE "service_departments" ADD CONSTRAINT "service_departments_head_id_fkey" FOREIGN KEY ("head_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "department_members" ADD CONSTRAINT "department_members_department_id_fkey" FOREIGN KEY ("department_id") REFERENCES "service_departments"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "department_members" ADD CONSTRAINT "department_members_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- The starting list (section 4.2 of the documentation). The school can rename, add or switch off departments.
INSERT INTO "service_departments" ("name", "name_am", "summary", "position") VALUES
  ('Education', 'ትምህርት ክፍል', 'Classes, teachers, lesson plans, exams and quizzes.', 1),
  ('Hymn', 'መዝሙር ክፍል', 'Hymn practice, approved hymns, instruments and feast-day service.', 2),
  ('Arts', 'ኪነ ጥበብ ክፍል', 'Drama, poems and literature; checks works before they are shown.', 3),
  ('Member Affairs', 'አባላት ጉዳይ ክፍል', 'Membership forms, attendance checking, follow-up and counselling.', 4),
  ('Children', 'ሕፃናት ክፍል', 'The children''s programme: its own hymns, lessons and attendance.', 5),
  ('Communication', 'መረጃና ግንኙነት ክፍል', 'Welcomes newcomers, announcements, links with other Sunday schools, trips.', 6),
  ('Programme', 'መርሐ ግብር ክፍል', 'The order of the weekly programme, hall use and the monthly assembly.', 7),
  ('Development', 'ልማት ክፍል', 'Income projects and maintenance.', 8),
  ('Charity', 'በጎ አድራጎት ክፍል', 'Help for members and others; tutorial classes.', 9),
  ('Accounts and Property', 'ሂሳብና ንብረት ክፍል', 'Monthly contributions, receipts, expenses and the property list.', 10),
  ('Audit', 'ኦዲትና ኢንስፔክሽን ክፍል', 'Checks the accounts and the work.', 11),
  ('Library', 'ቤተ መጻሕፍት', 'Books and teaching materials.', 12),
  ('Audio-visual', 'ኦዲዮ ቪዥዋል ክፍል', 'Recording and sound.', 13);
