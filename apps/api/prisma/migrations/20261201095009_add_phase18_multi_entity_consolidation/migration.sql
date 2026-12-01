-- CreateTable
CREATE TABLE "FxRate" (
    "id" TEXT NOT NULL,
    "organisationId" TEXT NOT NULL,
    "fromCurrency" TEXT NOT NULL,
    "toCurrency" TEXT NOT NULL,
    "effectiveDate" TIMESTAMP(3) NOT NULL,
    "closingRate" DOUBLE PRECISION NOT NULL,
    "averageRate" DOUBLE PRECISION NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "FxRate_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ConsolidationGroup" (
    "id" TEXT NOT NULL,
    "organisationId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "reportingCurrency" TEXT NOT NULL,
    "reportingFramework" TEXT NOT NULL DEFAULT 'IFRS',
    "locale" TEXT NOT NULL DEFAULT 'en-IN',
    "createdById" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ConsolidationGroup_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ConsolidationMember" (
    "id" TEXT NOT NULL,
    "groupId" TEXT NOT NULL,
    "entityId" TEXT NOT NULL,
    "ownershipPctBps" INTEGER NOT NULL DEFAULT 10000,
    "consolidationMethod" TEXT NOT NULL DEFAULT 'FULL',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ConsolidationMember_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "IntercompanyTransaction" (
    "id" TEXT NOT NULL,
    "groupId" TEXT NOT NULL,
    "fromEntityId" TEXT NOT NULL,
    "toEntityId" TEXT NOT NULL,
    "eliminationType" TEXT NOT NULL,
    "amountMinor" BIGINT NOT NULL,
    "currency" TEXT NOT NULL,
    "eliminated" BOOLEAN NOT NULL DEFAULT true,
    "description" TEXT NOT NULL,
    "createdById" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "IntercompanyTransaction_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "FxRate_organisationId_fromCurrency_toCurrency_idx" ON "FxRate"("organisationId", "fromCurrency", "toCurrency");

-- CreateIndex
CREATE UNIQUE INDEX "FxRate_organisationId_fromCurrency_toCurrency_effectiveDate_key" ON "FxRate"("organisationId", "fromCurrency", "toCurrency", "effectiveDate");

-- CreateIndex
CREATE UNIQUE INDEX "ConsolidationGroup_organisationId_name_key" ON "ConsolidationGroup"("organisationId", "name");

-- CreateIndex
CREATE UNIQUE INDEX "ConsolidationMember_groupId_entityId_key" ON "ConsolidationMember"("groupId", "entityId");

-- CreateIndex
CREATE INDEX "IntercompanyTransaction_groupId_idx" ON "IntercompanyTransaction"("groupId");

-- AddForeignKey
ALTER TABLE "FxRate" ADD CONSTRAINT "FxRate_organisationId_fkey" FOREIGN KEY ("organisationId") REFERENCES "Organisation"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ConsolidationGroup" ADD CONSTRAINT "ConsolidationGroup_organisationId_fkey" FOREIGN KEY ("organisationId") REFERENCES "Organisation"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ConsolidationMember" ADD CONSTRAINT "ConsolidationMember_groupId_fkey" FOREIGN KEY ("groupId") REFERENCES "ConsolidationGroup"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ConsolidationMember" ADD CONSTRAINT "ConsolidationMember_entityId_fkey" FOREIGN KEY ("entityId") REFERENCES "Entity"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "IntercompanyTransaction" ADD CONSTRAINT "IntercompanyTransaction_groupId_fkey" FOREIGN KEY ("groupId") REFERENCES "ConsolidationGroup"("id") ON DELETE CASCADE ON UPDATE CASCADE;
