-- CreateTable
CREATE TABLE "AccountMapping" (
    "id" TEXT NOT NULL,
    "entityId" TEXT NOT NULL,
    "accountId" TEXT NOT NULL,
    "lineCategory" TEXT NOT NULL,
    "noteNumber" TEXT,
    "displayOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AccountMapping_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DisclosureNote" (
    "id" TEXT NOT NULL,
    "entityId" TEXT NOT NULL,
    "noteKey" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "content" TEXT NOT NULL,
    "updatedBy" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "DisclosureNote_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "AccountMapping_accountId_key" ON "AccountMapping"("accountId");

-- CreateIndex
CREATE INDEX "AccountMapping_entityId_lineCategory_idx" ON "AccountMapping"("entityId", "lineCategory");

-- CreateIndex
CREATE INDEX "DisclosureNote_entityId_idx" ON "DisclosureNote"("entityId");

-- CreateIndex
CREATE UNIQUE INDEX "DisclosureNote_entityId_noteKey_key" ON "DisclosureNote"("entityId", "noteKey");

-- AddForeignKey
ALTER TABLE "AccountMapping" ADD CONSTRAINT "AccountMapping_entityId_fkey" FOREIGN KEY ("entityId") REFERENCES "Entity"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AccountMapping" ADD CONSTRAINT "AccountMapping_accountId_fkey" FOREIGN KEY ("accountId") REFERENCES "Account"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DisclosureNote" ADD CONSTRAINT "DisclosureNote_entityId_fkey" FOREIGN KEY ("entityId") REFERENCES "Entity"("id") ON DELETE CASCADE ON UPDATE CASCADE;
