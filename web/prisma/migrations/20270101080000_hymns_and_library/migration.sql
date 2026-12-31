-- CreateEnum
CREATE TYPE "hymn_category" AS ENUM ('WEEKLY', 'FEAST', 'SPECIAL');

-- CreateEnum
CREATE TYPE "publish_status" AS ENUM ('DRAFT', 'PUBLISHED');

-- CreateEnum
CREATE TYPE "library_kind" AS ENUM ('FILE', 'BOOK');

-- CreateTable
CREATE TABLE "hymns" (
    "id" SERIAL NOT NULL,
    "title" VARCHAR(200) NOT NULL,
    "category" "hymn_category" NOT NULL DEFAULT 'WEEKLY',
    "occasion" VARCHAR(100),
    "lyrics" TEXT NOT NULL,
    "audio_url" VARCHAR(500),
    "source" VARCHAR(200),
    "status" "publish_status" NOT NULL DEFAULT 'DRAFT',
    "created_by_id" INTEGER,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "hymns_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "library_items" (
    "id" SERIAL NOT NULL,
    "title" VARCHAR(200) NOT NULL,
    "author" VARCHAR(150),
    "category" VARCHAR(100),
    "kind" "library_kind" NOT NULL DEFAULT 'FILE',
    "description" TEXT,
    "url" VARCHAR(500),
    "copies" INTEGER,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_by_id" INTEGER,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "library_items_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "hymns_category_idx" ON "hymns"("category");

-- AddForeignKey
ALTER TABLE "hymns" ADD CONSTRAINT "hymns_created_by_id_fkey" FOREIGN KEY ("created_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "library_items" ADD CONSTRAINT "library_items_created_by_id_fkey" FOREIGN KEY ("created_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
