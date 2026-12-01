-- CreateEnum
CREATE TYPE "TaxCategory" AS ENUM ('GST', 'TDS', 'TCS', 'INCOME_TAX', 'DEFERRED_TAX', 'VAT', 'SALES_TAX', 'CORPORATE_TAX', 'WITHHOLDING_TAX');

-- CreateTable
CREATE TABLE "TaxRule" (
    "id" TEXT NOT NULL,
    "jurisdiction" TEXT NOT NULL,
    "taxCategory" "TaxCategory" NOT NULL,
    "ruleCode" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "versionNumber" INTEGER NOT NULL,
    "rateBps" INTEGER NOT NULL,
    "thresholdMinor" BIGINT NOT NULL DEFAULT 0,
    "effectiveFrom" TIMESTAMP(3) NOT NULL,
    "effectiveTo" TIMESTAMP(3),
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "TaxRule_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TaxTransaction" (
    "id" TEXT NOT NULL,
    "entityId" TEXT NOT NULL,
    "taxCategory" "TaxCategory" NOT NULL,
    "ruleCode" TEXT NOT NULL,
    "counterpartyName" TEXT NOT NULL,
    "counterpartyTaxId" TEXT NOT NULL DEFAULT '',
    "transactionDate" TIMESTAMP(3) NOT NULL,
    "taxableAmountMinor" BIGINT NOT NULL,
    "cgstMinor" BIGINT NOT NULL DEFAULT 0,
    "sgstMinor" BIGINT NOT NULL DEFAULT 0,
    "igstMinor" BIGINT NOT NULL DEFAULT 0,
    "itcEligible" BOOLEAN NOT NULL DEFAULT true,
    "withholdingMinor" BIGINT NOT NULL DEFAULT 0,
    "totalTaxMinor" BIGINT NOT NULL,
    "createdById" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "TaxTransaction_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "GstReconciliationEntry" (
    "id" TEXT NOT NULL,
    "entityId" TEXT NOT NULL,
    "invoiceNumber" TEXT NOT NULL,
    "supplierGstin" TEXT NOT NULL,
    "booksTaxMinor" BIGINT NOT NULL,
    "portalTaxMinor" BIGINT NOT NULL,
    "varianceMinor" BIGINT NOT NULL,
    "matchStatus" TEXT NOT NULL,
    "createdById" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "GstReconciliationEntry_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "IncomeTaxComputation" (
    "id" TEXT NOT NULL,
    "entityId" TEXT NOT NULL,
    "financialYearLabel" TEXT NOT NULL,
    "accountingProfitMinor" BIGINT NOT NULL,
    "permanentDiffMinor" BIGINT NOT NULL DEFAULT 0,
    "temporaryDiffMinor" BIGINT NOT NULL DEFAULT 0,
    "taxableIncomeMinor" BIGINT NOT NULL,
    "currentTaxMinor" BIGINT NOT NULL,
    "deferredTaxAssetMinor" BIGINT NOT NULL DEFAULT 0,
    "deferredTaxLiabilityMinor" BIGINT NOT NULL DEFAULT 0,
    "effectiveTaxRateBps" INTEGER NOT NULL,
    "createdById" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "IncomeTaxComputation_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "TaxRule_jurisdiction_taxCategory_effectiveFrom_idx" ON "TaxRule"("jurisdiction", "taxCategory", "effectiveFrom");

-- CreateIndex
CREATE UNIQUE INDEX "TaxRule_jurisdiction_ruleCode_versionNumber_key" ON "TaxRule"("jurisdiction", "ruleCode", "versionNumber");

-- CreateIndex
CREATE INDEX "TaxTransaction_entityId_taxCategory_transactionDate_idx" ON "TaxTransaction"("entityId", "taxCategory", "transactionDate");

-- CreateIndex
CREATE INDEX "GstReconciliationEntry_entityId_matchStatus_idx" ON "GstReconciliationEntry"("entityId", "matchStatus");

-- CreateIndex
CREATE INDEX "IncomeTaxComputation_entityId_financialYearLabel_idx" ON "IncomeTaxComputation"("entityId", "financialYearLabel");

-- AddForeignKey
ALTER TABLE "TaxTransaction" ADD CONSTRAINT "TaxTransaction_entityId_fkey" FOREIGN KEY ("entityId") REFERENCES "Entity"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GstReconciliationEntry" ADD CONSTRAINT "GstReconciliationEntry_entityId_fkey" FOREIGN KEY ("entityId") REFERENCES "Entity"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "IncomeTaxComputation" ADD CONSTRAINT "IncomeTaxComputation_entityId_fkey" FOREIGN KEY ("entityId") REFERENCES "Entity"("id") ON DELETE CASCADE ON UPDATE CASCADE;
