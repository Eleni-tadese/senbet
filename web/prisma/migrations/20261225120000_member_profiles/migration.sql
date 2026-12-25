-- CreateEnum
CREATE TYPE "member_status" AS ENUM ('LEARNER', 'MEMBER', 'AT_RISK', 'INACTIVE', 'LEFT');

-- CreateTable
CREATE TABLE "member_profiles" (
    "id" SERIAL NOT NULL,
    "user_id" INTEGER NOT NULL,
    "baptismal_name" VARCHAR(100),
    "birth_date" DATE,
    "phone" VARCHAR(20),
    "telegram" VARCHAR(50),
    "address" VARCHAR(255),
    "occupation" VARCHAR(150),
    "sms_opt_in" BOOLEAN NOT NULL DEFAULT false,
    "guardian_name" VARCHAR(100),
    "guardian_phone" VARCHAR(20),
    "emergency_name" VARCHAR(100),
    "emergency_phone" VARCHAR(20),
    "emergency_relation" VARCHAR(50),
    "confession_father" VARCHAR(100),
    "is_deacon" BOOLEAN NOT NULL DEFAULT false,
    "previous_sunday_school" VARCHAR(150),
    "serving" VARCHAR(150),
    "status" "member_status" NOT NULL DEFAULT 'LEARNER',
    "joined_on" DATE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "language" VARCHAR(2) NOT NULL DEFAULT 'en',
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "member_profiles_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "member_profiles_user_id_key" ON "member_profiles"("user_id");

-- AddForeignKey
ALTER TABLE "member_profiles" ADD CONSTRAINT "member_profiles_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Every person who already has an account gets an empty profile.
INSERT INTO "member_profiles" ("user_id", "updated_at")
SELECT "id", CURRENT_TIMESTAMP FROM "users"
WHERE NOT EXISTS (SELECT 1 FROM "member_profiles" p WHERE p."user_id" = "users"."id");
