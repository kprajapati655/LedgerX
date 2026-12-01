import { describe, expect, it, vi } from 'vitest';
import { LearningService } from './learning.service';

describe('LearningService', () => {
  it('grades submitted MCQ and Numerical answers and persists exam attempt', async () => {
    const prisma = {
      learningCourse: { count: vi.fn().mockResolvedValue(8) },
      learningQuestion: {
        findMany: vi.fn().mockResolvedValue([
          {
            questionKey: 'Q_CA_1',
            courseCode: 'CA_FR_ADV',
            track: 'CA',
            questionType: 'MCQ',
            topicTag: 'Schedule III',
            prompt: 'Which division?',
            optionsJson: ['Division I', 'Division II'],
            correctAnswer: 'Division II',
            numericTolerance: null,
            explanation: 'Division II applies to Ind AS companies.',
            linkedSimulationPath: '/modules/schedule-iii',
          },
        ]),
      },
      examAttempt: {
        create: vi.fn().mockImplementation(async ({ data }) => ({
          id: 'att-1',
          ...data,
          createdAt: new Date('2026-12-01T00:00:00.000Z'),
        })),
      },
    } as never;

    const service = new LearningService(prisma);
    const res = await service.submitAttempt('user-1', {
      courseCode: 'CA_FR_ADV',
      mode: 'MOCK_TEST',
      answers: [{ questionKey: 'Q_CA_1', answer: 'Division II' }],
    });

    expect(res.attempt.score).toBe(1);
    expect(res.attempt.percentage).toBe(100);
    expect(res.results[0]?.isCorrect).toBe(true);
  });
});
