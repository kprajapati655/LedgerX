-- CreateEnum
CREATE TYPE "SourceDocumentType" AS ENUM ('SALES_INVOICE', 'PURCHASE_INVOICE', 'RECEIPT', 'PAYMENT', 'BANK_STATEMENT', 'EXPENSE_BILL', 'FIXED_ASSET_INVOICE', 'CREDIT_NOTE', 'DEBIT_NOTE', 'LOAN_AGREEMENT', 'PAYROLL_DOCUMENT', 'CONTRACT');

-- CreateEnum
CREATE TYPE "VoucherLabMode" AS ENUM ('GUIDED', 'PRACTICE', 'EXAMINATION', 'PROFESSIONAL', 'CASE_STUDY');

-- CreateEnum
CREATE TYPE "SourceDocumentStatus" AS ENUM ('UPLOADED', 'EXTRACTED', 'VERIFIED', 'POSTED');

-- CreateTable
CREATE TABLE "SourceDocument" (
    "id" TEXT NOT NULL,
    "entityId" TEXT NOT NULL,
    "documentType" "SourceDocumentType" NOT NULL,
    "labMode" "VoucherLabMode" NOT NULL DEFAULT 'GUIDED',
    "documentNumber" TEXT NOT NULL,
    "counterparty" TEXT NOT NULL,
    "documentDate" TIMESTAMP(3) NOT NULL,
    "currency" TEXT NOT NULL,
    "subtotalMinor" BIGINT NOT NULL,
    "taxMinor" BIGINT NOT NULL DEFAULT 0,
    "totalMinor" BIGINT NOT NULL,
    "extractionVerified" BOOLEAN NOT NULL DEFAULT false,
    "verifiedById" TEXT,
    "verifiedAt" TIMESTAMP(3),
    "status" "SourceDocumentStatus" NOT NULL DEFAULT 'EXTRACTED',
    "postedVoucherId" TEXT,
    "createdById" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SourceDocument_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "SourceDocument_postedVoucherId_key" ON "SourceDocument"("postedVoucherId");

-- CreateIndex
CREATE INDEX "SourceDocument_entityId_status_idx" ON "SourceDocument"("entityId", "status");

-- AddForeignKey
ALTER TABLE "SourceDocument" ADD CONSTRAINT "SourceDocument_entityId_fkey" FOREIGN KEY ("entityId") REFERENCES "Entity"("id") ON DELETE CASCADE ON UPDATE CASCADE;
