-- CreateTable
CREATE TABLE "BudgetPlan" (
    "id" TEXT NOT NULL,
    "entityId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "financialYearLabel" TEXT NOT NULL,
    "accountCode" TEXT NOT NULL,
    "accountName" TEXT NOT NULL,
    "isRevenueLine" BOOLEAN NOT NULL DEFAULT false,
    "budgetAmountMinor" BIGINT NOT NULL,
    "actualAmountMinor" BIGINT NOT NULL DEFAULT 0,
    "createdById" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "BudgetPlan_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CapitalBudgetProject" (
    "id" TEXT NOT NULL,
    "entityId" TEXT NOT NULL,
    "projectName" TEXT NOT NULL,
    "discountRateBps" INTEGER NOT NULL,
    "initialOutlayMinor" BIGINT NOT NULL,
    "cashFlowsJson" JSONB NOT NULL,
    "npvMinor" BIGINT NOT NULL,
    "irrBps" INTEGER NOT NULL,
    "paybackPeriods" DOUBLE PRECISION NOT NULL,
    "createdById" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CapitalBudgetProject_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "BudgetPlan_entityId_financialYearLabel_idx" ON "BudgetPlan"("entityId", "financialYearLabel");

-- CreateIndex
CREATE INDEX "CapitalBudgetProject_entityId_idx" ON "CapitalBudgetProject"("entityId");

-- AddForeignKey
ALTER TABLE "BudgetPlan" ADD CONSTRAINT "BudgetPlan_entityId_fkey" FOREIGN KEY ("entityId") REFERENCES "Entity"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CapitalBudgetProject" ADD CONSTRAINT "CapitalBudgetProject_entityId_fkey" FOREIGN KEY ("entityId") REFERENCES "Entity"("id") ON DELETE CASCADE ON UPDATE CASCADE;
