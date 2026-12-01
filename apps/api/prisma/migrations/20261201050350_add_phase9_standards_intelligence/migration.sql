-- CreateEnum
CREATE TYPE "StandardBody" AS ENUM ('IFRS', 'IAS', 'IFRIC', 'SIC', 'IFRS_SME', 'IND_AS', 'COMPANIES_ACT_2013', 'MCA_NOTIFICATION', 'SCHEDULE_III', 'US_GAAP', 'FASB_ASC', 'SEC');

-- CreateEnum
CREATE TYPE "SourceVerificationStatus" AS ENUM ('IDENTIFIED', 'PENDING_VERIFICATION', 'VERIFIED', 'SUPERSEDED');

-- CreateTable
CREATE TABLE "OfficialSource" (
    "id" TEXT NOT NULL,
    "publisher" TEXT NOT NULL,
    "documentTitle" TEXT NOT NULL,
    "url" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "OfficialSource_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Standard" (
    "id" TEXT NOT NULL,
    "identifier" TEXT NOT NULL,
    "officialTitle" TEXT NOT NULL,
    "framework" "AccountingFramework" NOT NULL,
    "body" "StandardBody" NOT NULL,
    "topic" TEXT NOT NULL,
    "currentVersion" TEXT NOT NULL,
    "effectiveDate" TIMESTAMP(3) NOT NULL,
    "paragraphReference" TEXT NOT NULL,
    "officialSourceId" TEXT NOT NULL,
    "sourceVerificationStatus" "SourceVerificationStatus" NOT NULL DEFAULT 'IDENTIFIED',
    "treatmentExplanation" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Standard_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "StandardVersion" (
    "id" TEXT NOT NULL,
    "standardId" TEXT NOT NULL,
    "version" TEXT NOT NULL,
    "effectiveDate" TIMESTAMP(3) NOT NULL,
    "paragraphReference" TEXT NOT NULL,
    "amendmentSummary" TEXT NOT NULL,
    "recognitionGuidance" TEXT NOT NULL,
    "measurementGuidance" TEXT NOT NULL,
    "presentationGuidance" TEXT NOT NULL,
    "disclosureRequirements" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "StandardVersion_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AccountingPolicy" (
    "id" TEXT NOT NULL,
    "entityId" TEXT NOT NULL,
    "standardId" TEXT NOT NULL,
    "policyTitle" TEXT NOT NULL,
    "policyText" TEXT NOT NULL,
    "effectiveDate" TIMESTAMP(3) NOT NULL,
    "updatedBy" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AccountingPolicy_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Standard_identifier_key" ON "Standard"("identifier");

-- CreateIndex
CREATE INDEX "Standard_framework_body_idx" ON "Standard"("framework", "body");

-- CreateIndex
CREATE INDEX "Standard_topic_idx" ON "Standard"("topic");

-- CreateIndex
CREATE UNIQUE INDEX "StandardVersion_standardId_version_key" ON "StandardVersion"("standardId", "version");

-- CreateIndex
CREATE INDEX "AccountingPolicy_entityId_idx" ON "AccountingPolicy"("entityId");

-- CreateIndex
CREATE UNIQUE INDEX "AccountingPolicy_entityId_standardId_key" ON "AccountingPolicy"("entityId", "standardId");

-- AddForeignKey
ALTER TABLE "Standard" ADD CONSTRAINT "Standard_officialSourceId_fkey" FOREIGN KEY ("officialSourceId") REFERENCES "OfficialSource"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StandardVersion" ADD CONSTRAINT "StandardVersion_standardId_fkey" FOREIGN KEY ("standardId") REFERENCES "Standard"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AccountingPolicy" ADD CONSTRAINT "AccountingPolicy_entityId_fkey" FOREIGN KEY ("entityId") REFERENCES "Entity"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AccountingPolicy" ADD CONSTRAINT "AccountingPolicy_standardId_fkey" FOREIGN KEY ("standardId") REFERENCES "Standard"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
