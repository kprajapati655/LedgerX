-- CreateTable
CREATE TABLE "LearningCourse" (
    "id" TEXT NOT NULL,
    "courseCode" TEXT NOT NULL,
    "track" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "licenseAttribution" TEXT NOT NULL,
    "subjectsJson" JSONB NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "LearningCourse_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "LearningQuestion" (
    "id" TEXT NOT NULL,
    "questionKey" TEXT NOT NULL,
    "courseCode" TEXT NOT NULL,
    "track" TEXT NOT NULL,
    "questionType" TEXT NOT NULL,
    "topicTag" TEXT NOT NULL,
    "prompt" TEXT NOT NULL,
    "optionsJson" JSONB,
    "correctAnswer" TEXT NOT NULL,
    "numericTolerance" DOUBLE PRECISION,
    "explanation" TEXT NOT NULL,
    "linkedSimulationPath" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "LearningQuestion_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "LearningProgress" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "courseCode" TEXT NOT NULL,
    "lessonKey" TEXT NOT NULL,
    "completed" BOOLEAN NOT NULL DEFAULT false,
    "personalNotes" TEXT NOT NULL DEFAULT '',
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "LearningProgress_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ExamAttempt" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "courseCode" TEXT NOT NULL,
    "mode" TEXT NOT NULL,
    "score" INTEGER NOT NULL,
    "maxScore" INTEGER NOT NULL,
    "percentage" DOUBLE PRECISION NOT NULL,
    "weakAreasJson" JSONB NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ExamAttempt_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "LearningCourse_courseCode_key" ON "LearningCourse"("courseCode");

-- CreateIndex
CREATE INDEX "LearningCourse_track_idx" ON "LearningCourse"("track");

-- CreateIndex
CREATE UNIQUE INDEX "LearningQuestion_questionKey_key" ON "LearningQuestion"("questionKey");

-- CreateIndex
CREATE INDEX "LearningQuestion_track_courseCode_idx" ON "LearningQuestion"("track", "courseCode");

-- CreateIndex
CREATE INDEX "LearningProgress_userId_courseCode_idx" ON "LearningProgress"("userId", "courseCode");

-- CreateIndex
CREATE UNIQUE INDEX "LearningProgress_userId_lessonKey_key" ON "LearningProgress"("userId", "lessonKey");

-- CreateIndex
CREATE INDEX "ExamAttempt_userId_createdAt_idx" ON "ExamAttempt"("userId", "createdAt");

-- AddForeignKey
ALTER TABLE "LearningQuestion" ADD CONSTRAINT "LearningQuestion_courseCode_fkey" FOREIGN KEY ("courseCode") REFERENCES "LearningCourse"("courseCode") ON DELETE CASCADE ON UPDATE CASCADE;
