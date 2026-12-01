-- CreateEnum
CREATE TYPE "AdjustmentType" AS ENUM ('DEPRECIATION', 'AMORTISATION', 'ACCRUAL', 'PREPAYMENT', 'PROVISION', 'BAD_DEBTS', 'ECL', 'IMPAIRMENT', 'INVENTORY', 'DEFERRED_TAX', 'CURRENT_TAX', 'FOREIGN_EXCHANGE', 'LEASE', 'EMPLOYEE_BENEFITS', 'FAIR_VALUE');

-- CreateEnum
CREATE TYPE "DepreciationMethod" AS ENUM ('STRAIGHT_LINE', 'WRITTEN_DOWN_VALUE');

-- CreateTable
CREATE TABLE "AdjustmentSchedule" (
    "id" TEXT NOT NULL,
    "entityId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "adjustmentType" "AdjustmentType" NOT NULL,
    "method" "DepreciationMethod",
    "standardReference" TEXT,
    "debitAccountId" TEXT NOT NULL,
    "creditAccountId" TEXT NOT NULL,
    "totalAmountMinor" BIGINT NOT NULL,
    "residualValueMinor" BIGINT NOT NULL DEFAULT 0,
    "usefulLifePeriods" INTEGER NOT NULL,
    "annualRateBps" INTEGER,
    "recognizedMinor" BIGINT NOT NULL DEFAULT 0,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdById" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AdjustmentSchedule_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AdjustmentRun" (
    "id" TEXT NOT NULL,
    "scheduleId" TEXT NOT NULL,
    "accountingPeriodId" TEXT NOT NULL,
    "voucherId" TEXT NOT NULL,
    "amountMinor" BIGINT NOT NULL,
    "runDate" TIMESTAMP(3) NOT NULL,
    "createdById" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AdjustmentRun_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "AdjustmentSchedule_entityId_adjustmentType_idx" ON "AdjustmentSchedule"("entityId", "adjustmentType");

-- CreateIndex
CREATE UNIQUE INDEX "AdjustmentRun_voucherId_key" ON "AdjustmentRun"("voucherId");

-- CreateIndex
CREATE INDEX "AdjustmentRun_accountingPeriodId_idx" ON "AdjustmentRun"("accountingPeriodId");

-- CreateIndex
CREATE UNIQUE INDEX "AdjustmentRun_scheduleId_accountingPeriodId_key" ON "AdjustmentRun"("scheduleId", "accountingPeriodId");

-- AddForeignKey
ALTER TABLE "AdjustmentSchedule" ADD CONSTRAINT "AdjustmentSchedule_entityId_fkey" FOREIGN KEY ("entityId") REFERENCES "Entity"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AdjustmentSchedule" ADD CONSTRAINT "AdjustmentSchedule_debitAccountId_fkey" FOREIGN KEY ("debitAccountId") REFERENCES "Account"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AdjustmentSchedule" ADD CONSTRAINT "AdjustmentSchedule_creditAccountId_fkey" FOREIGN KEY ("creditAccountId") REFERENCES "Account"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AdjustmentRun" ADD CONSTRAINT "AdjustmentRun_scheduleId_fkey" FOREIGN KEY ("scheduleId") REFERENCES "AdjustmentSchedule"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AdjustmentRun" ADD CONSTRAINT "AdjustmentRun_accountingPeriodId_fkey" FOREIGN KEY ("accountingPeriodId") REFERENCES "AccountingPeriod"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AdjustmentRun" ADD CONSTRAINT "AdjustmentRun_voucherId_fkey" FOREIGN KEY ("voucherId") REFERENCES "Voucher"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
