-- CreateEnum
CREATE TYPE "ScheduleIIIDivision" AS ENUM ('DIVISION_I', 'DIVISION_II', 'DIVISION_III');

-- CreateEnum
CREATE TYPE "CompanyClassification" AS ENUM ('PUBLIC', 'PRIVATE', 'OPC', 'SECTION_8', 'BANKING', 'INSURANCE', 'NBFC');

-- CreateEnum
CREATE TYPE "CaroClauseStatus" AS ENUM ('COMPLIANT', 'EXCEPTION', 'NOT_APPLICABLE');

-- CreateTable
CREATE TABLE "EntityComplianceProfile" (
    "id" TEXT NOT NULL,
    "entityId" TEXT NOT NULL,
    "division" "ScheduleIIIDivision" NOT NULL,
    "amendmentVersion" TEXT NOT NULL DEFAULT 'MCA-2021',
    "companyType" "CompanyClassification" NOT NULL,
    "isIndAsApplicable" BOOLEAN NOT NULL,
    "isNbfc" BOOLEAN NOT NULL DEFAULT false,
    "isSmallCompany" BOOLEAN NOT NULL DEFAULT false,
    "paidUpCapitalAndReservesMinor" BIGINT NOT NULL DEFAULT 0,
    "totalBorrowingsMinor" BIGINT NOT NULL DEFAULT 0,
    "turnoverMinor" BIGINT NOT NULL DEFAULT 0,
    "updatedBy" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "EntityComplianceProfile_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CaroClauseAssessment" (
    "id" TEXT NOT NULL,
    "entityId" TEXT NOT NULL,
    "clauseNumber" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "status" "CaroClauseStatus" NOT NULL,
    "remarks" TEXT NOT NULL,
    "updatedBy" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CaroClauseAssessment_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "EntityComplianceProfile_entityId_key" ON "EntityComplianceProfile"("entityId");

-- CreateIndex
CREATE INDEX "CaroClauseAssessment_entityId_idx" ON "CaroClauseAssessment"("entityId");

-- CreateIndex
CREATE UNIQUE INDEX "CaroClauseAssessment_entityId_clauseNumber_key" ON "CaroClauseAssessment"("entityId", "clauseNumber");

-- AddForeignKey
ALTER TABLE "EntityComplianceProfile" ADD CONSTRAINT "EntityComplianceProfile_entityId_fkey" FOREIGN KEY ("entityId") REFERENCES "Entity"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CaroClauseAssessment" ADD CONSTRAINT "CaroClauseAssessment_entityId_fkey" FOREIGN KEY ("entityId") REFERENCES "Entity"("id") ON DELETE CASCADE ON UPDATE CASCADE;
