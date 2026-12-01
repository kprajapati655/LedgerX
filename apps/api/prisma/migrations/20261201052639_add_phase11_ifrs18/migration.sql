-- CreateEnum
CREATE TYPE "Ifrs18Category" AS ENUM ('OPERATING', 'INVESTING', 'FINANCING', 'INCOME_TAXES', 'DISCONTINUED_OPERATIONS');

-- CreateEnum
CREATE TYPE "Ifrs18ComparableSubtotal" AS ENUM ('OPERATING_PROFIT', 'PROFIT_BEFORE_FINANCING_AND_TAX', 'PROFIT_FOR_THE_YEAR');

-- CreateTable
CREATE TABLE "Ifrs18EntityConfig" (
    "id" TEXT NOT NULL,
    "entityId" TEXT NOT NULL,
    "earlyApplication" BOOLEAN NOT NULL DEFAULT false,
    "transitionNotes" TEXT NOT NULL DEFAULT '',
    "updatedBy" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Ifrs18EntityConfig_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Ifrs18AccountClassification" (
    "id" TEXT NOT NULL,
    "entityId" TEXT NOT NULL,
    "accountId" TEXT NOT NULL,
    "category" "Ifrs18Category" NOT NULL,
    "disaggregationGroup" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Ifrs18AccountClassification_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Ifrs18Mpm" (
    "id" TEXT NOT NULL,
    "entityId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "comparableSubtotal" "Ifrs18ComparableSubtotal" NOT NULL,
    "adjustmentsJson" JSONB NOT NULL,
    "createdById" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Ifrs18Mpm_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Ifrs18EntityConfig_entityId_key" ON "Ifrs18EntityConfig"("entityId");

-- CreateIndex
CREATE UNIQUE INDEX "Ifrs18AccountClassification_accountId_key" ON "Ifrs18AccountClassification"("accountId");

-- CreateIndex
CREATE INDEX "Ifrs18AccountClassification_entityId_category_idx" ON "Ifrs18AccountClassification"("entityId", "category");

-- CreateIndex
CREATE INDEX "Ifrs18Mpm_entityId_idx" ON "Ifrs18Mpm"("entityId");

-- CreateIndex
CREATE UNIQUE INDEX "Ifrs18Mpm_entityId_name_key" ON "Ifrs18Mpm"("entityId", "name");

-- AddForeignKey
ALTER TABLE "Ifrs18EntityConfig" ADD CONSTRAINT "Ifrs18EntityConfig_entityId_fkey" FOREIGN KEY ("entityId") REFERENCES "Entity"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Ifrs18AccountClassification" ADD CONSTRAINT "Ifrs18AccountClassification_entityId_fkey" FOREIGN KEY ("entityId") REFERENCES "Entity"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Ifrs18AccountClassification" ADD CONSTRAINT "Ifrs18AccountClassification_accountId_fkey" FOREIGN KEY ("accountId") REFERENCES "Account"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Ifrs18Mpm" ADD CONSTRAINT "Ifrs18Mpm_entityId_fkey" FOREIGN KEY ("entityId") REFERENCES "Entity"("id") ON DELETE CASCADE ON UPDATE CASCADE;
