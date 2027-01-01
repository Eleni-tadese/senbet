-- AlterEnum
ALTER TYPE "event_kind" ADD VALUE 'HYMN_PRACTICE';

-- CreateTable
CREATE TABLE "service_plans" (
    "id" SERIAL NOT NULL,
    "title" VARCHAR(200) NOT NULL,
    "date" DATE NOT NULL,
    "note" TEXT,
    "status" "publish_status" NOT NULL DEFAULT 'DRAFT',
    "event_id" INTEGER,
    "created_by_id" INTEGER,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "service_plans_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "service_plan_hymns" (
    "plan_id" INTEGER NOT NULL,
    "hymn_id" INTEGER NOT NULL,
    "position" INTEGER NOT NULL,

    CONSTRAINT "service_plan_hymns_pkey" PRIMARY KEY ("plan_id","hymn_id")
);

-- CreateTable
CREATE TABLE "library_loans" (
    "id" SERIAL NOT NULL,
    "item_id" INTEGER NOT NULL,
    "user_id" INTEGER NOT NULL,
    "lent_on" DATE NOT NULL,
    "due_on" DATE,
    "returned_on" DATE,
    "recorded_by_id" INTEGER,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "library_loans_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "service_plans_date_idx" ON "service_plans"("date");

-- CreateIndex
CREATE INDEX "library_loans_item_id_idx" ON "library_loans"("item_id");

-- CreateIndex
CREATE INDEX "library_loans_user_id_idx" ON "library_loans"("user_id");

-- AddForeignKey
ALTER TABLE "service_plans" ADD CONSTRAINT "service_plans_event_id_fkey" FOREIGN KEY ("event_id") REFERENCES "events"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "service_plans" ADD CONSTRAINT "service_plans_created_by_id_fkey" FOREIGN KEY ("created_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "service_plan_hymns" ADD CONSTRAINT "service_plan_hymns_plan_id_fkey" FOREIGN KEY ("plan_id") REFERENCES "service_plans"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "service_plan_hymns" ADD CONSTRAINT "service_plan_hymns_hymn_id_fkey" FOREIGN KEY ("hymn_id") REFERENCES "hymns"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "library_loans" ADD CONSTRAINT "library_loans_item_id_fkey" FOREIGN KEY ("item_id") REFERENCES "library_items"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "library_loans" ADD CONSTRAINT "library_loans_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "library_loans" ADD CONSTRAINT "library_loans_recorded_by_id_fkey" FOREIGN KEY ("recorded_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
