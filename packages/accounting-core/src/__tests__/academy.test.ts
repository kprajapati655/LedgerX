import { describe, expect, it } from 'vitest';
import {
  STARTER_ACADEMY_COURSES,
  STARTER_ACADEMY_QUESTIONS,
  evaluateAcademySubmission,
} from '../academy.js';

describe('Commerce Learning Academy pure engine', () => {
  it('covers all 8 required tracks with original license attribution', () => {
    const tracks = new Set(STARTER_ACADEMY_COURSES.map((c) => c.track));
    expect(tracks.size).toBe(8);
    for (const course of STARTER_ACADEMY_COURSES) {
      expect(course.licenseAttribution).toContain('Original LedgerX');
    }
  });

  it('grades MCQ, Numerical, and Case Study submissions and identifies weak areas', () => {
    const graded = evaluateAcademySubmission(STARTER_ACADEMY_QUESTIONS, [
      { questionKey: 'Q_CA_1', answer: 'Division II' },
      { questionKey: 'Q_ACCA_1', answer: '1 January 2027' },
      { questionKey: 'Q_CMA_NUM_1', answer: '500' },
      { questionKey: 'Q_CPA_CASE_1', answer: 'Qualified' },
    ]);

    expect(graded.score).toBe(3);
    expect(graded.maxScore).toBe(4);
    expect(graded.percentage).toBe(75);
    expect(graded.weakAreas).toEqual(['Audit Opinion']);
  });
});
