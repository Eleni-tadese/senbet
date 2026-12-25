-- The Sunday school's own roles replace the first design's role names.
-- A renamed role keeps the people who hold it.

UPDATE "roles" SET "name" = 'DepartmentHead',       "description" = 'Leads one service department'            WHERE "name" = 'ServiceAdmin';
UPDATE "roles" SET "name" = 'EducationHead',        "description" = 'Grades, subjects, teachers, exams'        WHERE "name" = 'CourseCoordinator';
UPDATE "roles" SET "name" = 'EventOrganizer',       "description" = 'Creates events and takes their attendance' WHERE "name" = 'EventManager';
UPDATE "roles" SET "name" = 'Counselor',            "description" = 'Answers private questions'                WHERE "name" = 'QACounselor';
UPDATE "roles" SET "name" = 'CommunicationOfficer', "description" = 'Announcements; checks public questions'   WHERE "name" = 'QAModerator';
UPDATE "roles" SET "description" = 'System administrator: users, roles, settings' WHERE "name" = 'SuperAdmin';

-- Not used in a Sunday school: every person is a member without needing a role, and there are no family groups.
DELETE FROM "roles" WHERE "name" IN ('Student', 'FamilyAdmin');

INSERT INTO "roles" ("name", "description") VALUES
  ('Chairperson',   'Leads the Sunday school; sees everything in it'),
  ('Secretary',     'Minutes, letters and reports'),
  ('Teacher',       'Lessons, attendance and marks of their own classes'),
  ('HymnLeader',    'Hymn library, service plans, practice attendance'),
  ('MemberAffairs', 'Applications, membership, follow-up of absent members'),
  ('Treasurer',     'Monthly contributions, income and expenses'),
  ('Auditor',       'Reads the accounts and reports; changes nothing'),
  ('ParishViewer',  'Parish council: reads the reports only');
