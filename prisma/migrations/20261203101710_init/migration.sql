-- CreateTable
CREATE TABLE "Catalogue" (
    "slug" TEXT NOT NULL,
    "sortOrder" INTEGER NOT NULL,
    "kind" TEXT NOT NULL,
    "titleSv" TEXT NOT NULL,
    "titleEn" TEXT NOT NULL,
    "tabTitleSv" TEXT NOT NULL,
    "tabTitleEn" TEXT NOT NULL,
    "descriptionSv" TEXT,
    "descriptionEn" TEXT,
    "aboutSv" TEXT,
    "aboutEn" TEXT,
    "cardCount" INTEGER NOT NULL,
    "imageCount" INTEGER NOT NULL,

    CONSTRAINT "Catalogue_pkey" PRIMARY KEY ("slug")
);

-- CreateTable
CREATE TABLE "Subject" (
    "catalogueSlug" TEXT NOT NULL,
    "id" INTEGER NOT NULL,
    "parentId" INTEGER,
    "position" INTEGER NOT NULL,
    "startPosition" INTEGER NOT NULL,
    "endPosition" INTEGER NOT NULL,
    "nameSv" TEXT NOT NULL,
    "nameEn" TEXT NOT NULL,

    CONSTRAINT "Subject_pkey" PRIMARY KEY ("catalogueSlug","id")
);

-- CreateTable
CREATE TABLE "Card" (
    "catalogueSlug" TEXT NOT NULL,
    "position" INTEGER NOT NULL,
    "hidden" BOOLEAN NOT NULL DEFAULT false,
    "hasImage" BOOLEAN NOT NULL DEFAULT true,
    "ocrText" TEXT,
    "indexText" TEXT,
    "searchText" TEXT,

    CONSTRAINT "Card_pkey" PRIMARY KEY ("catalogueSlug","position")
);

-- CreateIndex
CREATE INDEX "Subject_catalogueSlug_startPosition_idx" ON "Subject"("catalogueSlug", "startPosition");

-- AddForeignKey
ALTER TABLE "Subject" ADD CONSTRAINT "Subject_catalogueSlug_fkey" FOREIGN KEY ("catalogueSlug") REFERENCES "Catalogue"("slug") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Card" ADD CONSTRAINT "Card_catalogueSlug_fkey" FOREIGN KEY ("catalogueSlug") REFERENCES "Catalogue"("slug") ON DELETE CASCADE ON UPDATE CASCADE;

-- ---------------------------------------------------------------------------
-- Search indexes (not expressible in schema.prisma). src/lib/search.ts uses
-- exactly these expressions, so the planner can use the indexes.
-- ---------------------------------------------------------------------------
CREATE EXTENSION IF NOT EXISTS pg_trgm;

-- Word search with prefix support ("fa*"). 'simple' = no stemming: the text is
-- Swedish, German, English, Latin... on the same cards.
CREATE INDEX "Card_searchText_fts_idx" ON "Card"
  USING GIN (to_tsvector('simple', coalesce("searchText", '')));

-- Fuzzy search that survives OCR errors ("Ghristopher" for "Christopher").
CREATE INDEX "Card_searchText_trgm_idx" ON "Card"
  USING GIN (lower(coalesce("searchText", '')) gin_trgm_ops);
