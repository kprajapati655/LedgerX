import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import {
  STARTER_ACADEMY_COURSES,
  STARTER_ACADEMY_QUESTIONS,
  evaluateAcademySubmission,
  type AcademyQuestionDefinition,
  type AcademyQuestionType,
  type AcademyTrack,
} from '@ledgerx/accounting-core';
import type {
  ExamAttemptSummary,
  LearningCourseSummary,
  LearningProgressSummary,
  LearningQuestionSummary,
} from '@ledgerx/shared';
import type {
  SubmitExamAttemptInput,
  UpsertLearningProgressInput,
} from '@ledgerx/validation';
import { PrismaService } from '../database/prisma.service';

@Injectable()
export class LearningService {
  constructor(private readonly prisma: PrismaService) {}

  private async ensureStarterCurriculum() {
    const count = await this.prisma.learningCourse.count();
    if (count > 0) return;

    await this.prisma.learningCourse.createMany({
      data: STARTER_ACADEMY_COURSES.map((c) => ({
        courseCode: c.courseCode,
        track: c.track,
        title: c.title,
        description: c.description,
        licenseAttribution: c.licenseAttribution,
        subjectsJson: c.subjects as unknown as Prisma.InputJsonValue,
      })),
      skipDuplicates: true,
    });

    await this.prisma.learningQuestion.createMany({
      data: STARTER_ACADEMY_QUESTIONS.map((q) => ({
        questionKey: q.questionKey,
        courseCode: q.courseCode,
        track: q.track,
        questionType: q.questionType,
        topicTag: q.topicTag,
        prompt: q.prompt,
        optionsJson: q.options
          ? (q.options as unknown as Prisma.InputJsonValue)
          : Prisma.JsonNull,
        correctAnswer: q.correctAnswer,
        numericTolerance: q.numericTolerance ?? null,
        explanation: q.explanation,
        linkedSimulationPath: q.linkedSimulationPath,
      })),
      skipDuplicates: true,
    });
  }

  async listCourses(track?: string): Promise<LearningCourseSummary[]> {
    await this.ensureStarterCurriculum();
    const rows = await this.prisma.learningCourse.findMany({
      where: track ? { track: track.toUpperCase() } : {},
      orderBy: { courseCode: 'asc' },
    });

    return rows.map((r) => ({
      id: r.id,
      courseCode: r.courseCode,
      track: r.track,
      title: r.title,
      description: r.description,
      licenseAttribution: r.licenseAttribution,
      subjectsJson: r.subjectsJson,
    }));
  }

  async listQuestions(track?: string): Promise<LearningQuestionSummary[]> {
    await this.ensureStarterCurriculum();
    const rows = await this.prisma.learningQuestion.findMany({
      where: track ? { track: track.toUpperCase() } : {},
      orderBy: { questionKey: 'asc' },
    });

    return rows.map((q) => ({
      id: q.id,
      questionKey: q.questionKey,
      courseCode: q.courseCode,
      track: q.track,
      questionType: q.questionType as LearningQuestionSummary['questionType'],
      topicTag: q.topicTag,
      prompt: q.prompt,
      options: Array.isArray(q.optionsJson) ? (q.optionsJson as string[]) : [],
      explanation: q.explanation,
      linkedSimulationPath: q.linkedSimulationPath,
    }));
  }

  async listProgress(userId: string): Promise<LearningProgressSummary[]> {
    const rows = await this.prisma.learningProgress.findMany({
      where: { userId },
      orderBy: { updatedAt: 'desc' },
    });
    return rows.map((p) => ({
      id: p.id,
      lessonKey: p.lessonKey,
      courseCode: p.courseCode,
      completed: p.completed,
      personalNotes: p.personalNotes,
      updatedAt: p.updatedAt.toISOString(),
    }));
  }

  async upsertProgress(
    userId: string,
    input: UpsertLearningProgressInput,
  ): Promise<LearningProgressSummary> {
    const saved = await this.prisma.learningProgress.upsert({
      where: {
        userId_lessonKey: { userId, lessonKey: input.lessonKey },
      },
      create: {
        userId,
        courseCode: input.courseCode,
        lessonKey: input.lessonKey,
        completed: input.completed,
        personalNotes: input.personalNotes,
      },
      update: {
        completed: input.completed,
        personalNotes: input.personalNotes,
      },
    });

    return {
      id: saved.id,
      lessonKey: saved.lessonKey,
      courseCode: saved.courseCode,
      completed: saved.completed,
      personalNotes: saved.personalNotes,
      updatedAt: saved.updatedAt.toISOString(),
    };
  }

  async listAttempts(userId: string): Promise<ExamAttemptSummary[]> {
    const rows = await this.prisma.examAttempt.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
    });
    return rows.map((a) => ({
      id: a.id,
      courseCode: a.courseCode,
      mode: a.mode as ExamAttemptSummary['mode'],
      score: a.score,
      maxScore: a.maxScore,
      percentage: a.percentage,
      weakAreas: Array.isArray(a.weakAreasJson)
        ? (a.weakAreasJson as string[])
        : [],
      createdAt: a.createdAt.toISOString(),
    }));
  }

  async submitAttempt(userId: string, input: SubmitExamAttemptInput) {
    await this.ensureStarterCurriculum();
    const submittedKeys = input.answers.map((a) => a.questionKey);
    const dbQuestions = await this.prisma.learningQuestion.findMany({
      where: { questionKey: { in: submittedKeys } },
    });

    const definitions: AcademyQuestionDefinition[] = dbQuestions.map((q) => ({
      questionKey: q.questionKey,
      courseCode: q.courseCode,
      track: q.track as AcademyTrack,
      questionType: q.questionType as AcademyQuestionType,
      topicTag: q.topicTag,
      prompt: q.prompt,
      options: Array.isArray(q.optionsJson) ? (q.optionsJson as string[]) : undefined,
      correctAnswer: q.correctAnswer,
      numericTolerance: q.numericTolerance ?? undefined,
      explanation: q.explanation,
      linkedSimulationPath: q.linkedSimulationPath,
    }));

    const evaluation = evaluateAcademySubmission(definitions, input.answers);
    const created = await this.prisma.examAttempt.create({
      data: {
        userId,
        courseCode: input.courseCode,
        mode: input.mode,
        score: evaluation.score,
        maxScore: evaluation.maxScore,
        percentage: evaluation.percentage,
        weakAreasJson: evaluation.weakAreas as unknown as Prisma.InputJsonValue,
      },
    });

    return {
      attempt: {
        id: created.id,
        courseCode: created.courseCode,
        mode: created.mode as ExamAttemptSummary['mode'],
        score: created.score,
        maxScore: created.maxScore,
        percentage: created.percentage,
        weakAreas: evaluation.weakAreas,
        createdAt: created.createdAt.toISOString(),
      },
      results: evaluation.results,
    };
  }
}
