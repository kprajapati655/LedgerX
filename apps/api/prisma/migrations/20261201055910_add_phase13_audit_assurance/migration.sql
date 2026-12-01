-- CreateEnum
CREATE TYPE "AuditEngagementStatus" AS ENUM ('PLANNING', 'FIELDWORK', 'REVIEW', 'COMPLETED');

-- CreateEnum
CREATE TYPE "AuditRiskLevel" AS ENUM ('LOW', 'MEDIUM', 'HIGH');

-- CreateEnum
CREATE TYPE "AuditProcedureType" AS ENUM ('CONTROL_TEST', 'SUBSTANTIVE', 'VOUCHING', 'VERIFICATION');

-- CreateEnum
CREATE TYPE "AuditProgrammeStatus" AS ENUM ('PLANNED', 'IN_PROGRESS', 'COMPLETED', 'EXCEPTION');

-- CreateEnum
CREATE TYPE "AuditObservationStatus" AS ENUM ('OPEN', 'RESPONDED', 'RESOLVED', 'WAIVED');

-- CreateEnum
CREATE TYPE "AuditOpinionType" AS ENUM ('UNMODIFIED', 'QUALIFIED', 'ADVERSE', 'DISCLAIMER');

-- AlterTable
ALTER TABLE "AuditLog" ADD COLUMN     "entryHash" TEXT,
ADD COLUMN     "previousHash" TEXT,
ADD COLUMN     "sequenceNumber" INTEGER;

-- CreateTable
CREATE TABLE "AuditEngagement" (
    "id" TEXT NOT NULL,
    "entityId" TEXT NOT NULL,
    "financialYearId" TEXT,
    "title" TEXT NOT NULL,
    "scopeSummary" TEXT NOT NULL,
    "materialityBenchmark" TEXT NOT NULL,
    "benchmarkAmountMinor" BIGINT NOT NULL,
    "overallMaterialityMinor" BIGINT NOT NULL,
    "performanceMaterialityMinor" BIGINT NOT NULL,
    "clearlyTrivialMinor" BIGINT NOT NULL,
    "status" "AuditEngagementStatus" NOT NULL DEFAULT 'PLANNING',
    "createdById" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AuditEngagement_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AuditRiskAssessment" (
    "id" TEXT NOT NULL,
    "engagementId" TEXT NOT NULL,
    "area" TEXT NOT NULL,
    "assertion" TEXT NOT NULL,
    "controlDesignEffective" BOOLEAN NOT NULL DEFAULT true,
    "internalControlNotes" TEXT NOT NULL DEFAULT '',
    "inherentRisk" "AuditRiskLevel" NOT NULL,
    "controlRisk" "AuditRiskLevel" NOT NULL,
    "detectionRisk" "AuditRiskLevel" NOT NULL,
    "auditApproach" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AuditRiskAssessment_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AuditProgrammeItem" (
    "id" TEXT NOT NULL,
    "engagementId" TEXT NOT NULL,
    "procedureType" "AuditProcedureType" NOT NULL,
    "area" TEXT NOT NULL,
    "procedureText" TEXT NOT NULL,
    "samplingMethod" TEXT NOT NULL DEFAULT 'RANDOM',
    "populationCount" INTEGER NOT NULL DEFAULT 0,
    "populationValueMinor" BIGINT NOT NULL DEFAULT 0,
    "recommendedSampleSize" INTEGER NOT NULL DEFAULT 0,
    "status" "AuditProgrammeStatus" NOT NULL DEFAULT 'PLANNED',
    "conclusion" TEXT NOT NULL DEFAULT '',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AuditProgrammeItem_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AuditWorkingPaper" (
    "id" TEXT NOT NULL,
    "engagementId" TEXT NOT NULL,
    "programmeItemId" TEXT,
    "refCode" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "evidenceSummary" TEXT NOT NULL,
    "linkedVoucherId" TEXT,
    "preparedById" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AuditWorkingPaper_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AuditObservation" (
    "id" TEXT NOT NULL,
    "engagementId" TEXT NOT NULL,
    "area" TEXT NOT NULL,
    "severity" "AuditRiskLevel" NOT NULL,
    "exceptionAmountMinor" BIGINT NOT NULL DEFAULT 0,
    "observationText" TEXT NOT NULL,
    "managementResponse" TEXT NOT NULL DEFAULT '',
    "status" "AuditObservationStatus" NOT NULL DEFAULT 'OPEN',
    "createdById" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AuditObservation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AuditReport" (
    "id" TEXT NOT NULL,
    "engagementId" TEXT NOT NULL,
    "opinionType" "AuditOpinionType" NOT NULL,
    "basisForOpinion" TEXT NOT NULL,
    "keyAuditMatters" TEXT NOT NULL DEFAULT '',
    "issuedById" TEXT NOT NULL,
    "issuedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AuditReport_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "AuditEngagement_entityId_status_idx" ON "AuditEngagement"("entityId", "status");

-- CreateIndex
CREATE INDEX "AuditRiskAssessment_engagementId_idx" ON "AuditRiskAssessment"("engagementId");

-- CreateIndex
CREATE INDEX "AuditProgrammeItem_engagementId_procedureType_idx" ON "AuditProgrammeItem"("engagementId", "procedureType");

-- CreateIndex
CREATE INDEX "AuditWorkingPaper_engagementId_idx" ON "AuditWorkingPaper"("engagementId");

-- CreateIndex
CREATE INDEX "AuditObservation_engagementId_status_idx" ON "AuditObservation"("engagementId", "status");

-- CreateIndex
CREATE INDEX "AuditReport_engagementId_idx" ON "AuditReport"("engagementId");

-- CreateIndex
CREATE INDEX "AuditLog_sequenceNumber_idx" ON "AuditLog"("sequenceNumber");

-- AddForeignKey
ALTER TABLE "AuditEngagement" ADD CONSTRAINT "AuditEngagement_entityId_fkey" FOREIGN KEY ("entityId") REFERENCES "Entity"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AuditRiskAssessment" ADD CONSTRAINT "AuditRiskAssessment_engagementId_fkey" FOREIGN KEY ("engagementId") REFERENCES "AuditEngagement"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AuditProgrammeItem" ADD CONSTRAINT "AuditProgrammeItem_engagementId_fkey" FOREIGN KEY ("engagementId") REFERENCES "AuditEngagement"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AuditWorkingPaper" ADD CONSTRAINT "AuditWorkingPaper_engagementId_fkey" FOREIGN KEY ("engagementId") REFERENCES "AuditEngagement"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AuditWorkingPaper" ADD CONSTRAINT "AuditWorkingPaper_programmeItemId_fkey" FOREIGN KEY ("programmeItemId") REFERENCES "AuditProgrammeItem"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AuditObservation" ADD CONSTRAINT "AuditObservation_engagementId_fkey" FOREIGN KEY ("engagementId") REFERENCES "AuditEngagement"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AuditReport" ADD CONSTRAINT "AuditReport_engagementId_fkey" FOREIGN KEY ("engagementId") REFERENCES "AuditEngagement"("id") ON DELETE CASCADE ON UPDATE CASCADE;
