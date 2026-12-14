-- CreateTable
CREATE TABLE "CardEdit" (
    "catalogueSlug" TEXT NOT NULL,
    "position" INTEGER NOT NULL,
    "hidden" BOOLEAN,
    "ocrText" TEXT,
    "importedHidden" BOOLEAN NOT NULL,
    "importedOcrText" TEXT,
    "editedBy" TEXT NOT NULL,
    "editedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CardEdit_pkey" PRIMARY KEY ("catalogueSlug","position")
);

-- CreateTable
CREATE TABLE "CatalogueInfo" (
    "catalogueSlug" TEXT NOT NULL,
    "intro" TEXT,
    "editedBy" TEXT NOT NULL,
    "editedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CatalogueInfo_pkey" PRIMARY KEY ("catalogueSlug")
);

-- CreateTable
CREATE TABLE "AdminLog" (
    "id" SERIAL NOT NULL,
    "at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "who" TEXT NOT NULL,
    "target" TEXT NOT NULL,
    "action" TEXT NOT NULL,

    CONSTRAINT "AdminLog_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "AdminLog_at_idx" ON "AdminLog"("at");
