export type AcademyTrack =
  | 'CA'
  | 'ACCA'
  | 'CMA_INDIA'
  | 'US_CMA'
  | 'CPA'
  | 'B_COM'
  | 'M_COM'
  | 'PROFESSIONAL_FINANCE';

export type AcademyQuestionType = 'MCQ' | 'NUMERICAL' | 'CASE_STUDY';

export interface AcademyLesson {
  lessonKey: string;
  title: string;
  notes: string;
  revisionSummary: string;
  linkedSimulationPath: string;
  linkedSimulationLabel: string;
}

export interface AcademyChapter {
  chapterKey: string;
  title: string;
  lessons: AcademyLesson[];
}

export interface AcademySubject {
  subjectKey: string;
  title: string;
  chapters: AcademyChapter[];
}

export interface AcademyCourseDefinition {
  courseCode: string;
  track: AcademyTrack;
  title: string;
  description: string;
  licenseAttribution: string;
  subjects: AcademySubject[];
}

export interface AcademyQuestionDefinition {
  questionKey: string;
  courseCode: string;
  track: AcademyTrack;
  questionType: AcademyQuestionType;
  topicTag: string;
  prompt: string;
  options?: string[];
  correctAnswer: string;
  numericTolerance?: number;
  explanation: string;
  linkedSimulationPath: string;
}

const LICENSE_NOTICE =
  'Original LedgerX Open Curriculum (CC-BY-4.0) — Authored independently without third-party copyrighted material.';

export const STARTER_ACADEMY_COURSES: readonly AcademyCourseDefinition[] = [
  {
    courseCode: 'CA_FR_ADV',
    track: 'CA',
    title: 'CA Final — Financial Reporting & Ind AS / Schedule III',
    description:
      'Double-entry mastery, Ind AS / AS compliance, Schedule III Division II statements, and CARO 2020 reporting.',
    licenseAttribution: LICENSE_NOTICE,
    subjects: [
      {
        subjectKey: 'CA_FR_1',
        title: 'Statutory Financial Reporting',
        chapters: [
          {
            chapterKey: 'CA_FR_1_CH1',
            title: 'Schedule III & CARO 2020',
            lessons: [
              {
                lessonKey: 'CA_FR_L1',
                title: 'Schedule III Division I/II/III Structure & Comparatives',
                notes:
                  'Division I governs Companies (AS) Rules, Division II governs Ind AS companies, and Division III governs NBFCs. Comparative figures for the immediately preceding period are mandatory.',
                revisionSummary:
                  'Verify entity applicability thresholds (turnover, borrowings, paid-up capital) before selecting Division II/III or CARO 2020 clauses.',
                linkedSimulationPath: '/modules/schedule-iii',
                linkedSimulationLabel: 'Open Schedule III & CARO Studio',
              },
              {
                lessonKey: 'CA_FR_L2',
                title: 'Source Document Vouching & Double-Entry Simulation',
                notes:
                  'Every sales invoice, purchase bill, and credit note must be verified against source evidence before posting balanced Debit = Credit vouchers.',
                revisionSummary:
                  'Always verify extraction fields before posting to General Ledger.',
                linkedSimulationPath: '/modules/voucher-lab',
                linkedSimulationLabel: 'Launch Voucher Lab Simulator',
              },
            ],
          },
        ],
      },
    ],
  },
  {
    courseCode: 'ACCA_SBR_18',
    track: 'ACCA',
    title: 'ACCA Strategic Business Reporting — IFRS 18 & Consolidation',
    description:
      'IFRS 18 primary financial statement presentation, Management-Defined Performance Measures (MPMs), and cross-statement tie-outs.',
    licenseAttribution: LICENSE_NOTICE,
    subjects: [
      {
        subjectKey: 'ACCA_SBR_1',
        title: 'IFRS 18 Presentation & Disclosure',
        chapters: [
          {
            chapterKey: 'ACCA_SBR_CH1',
            title: 'Operating, Investing & Financing Categories',
            lessons: [
              {
                lessonKey: 'ACCA_L1',
                title: 'IFRS 18 Mandatory Subtotals & MPM Reconciliations',
                notes:
                  'IFRS 18 (effective 1 Jan 2027) introduces Operating Profit and Profit Before Financing and Income Taxes, plus transparent MPM reconciliations.',
                revisionSummary:
                  'Classify every P&L line into Operating, Investing, Financing, Income Taxes, or Discontinued Operations.',
                linkedSimulationPath: '/modules/ifrs18',
                linkedSimulationLabel: 'Open IFRS 18 Engine',
              },
            ],
          },
        ],
      },
    ],
  },
  {
    courseCode: 'CMA_IN_COST',
    track: 'CMA_INDIA',
    title: 'CMA India — Cost & Management Accounting + GST Compliance',
    description:
      'Marginal vs Absorption costing, standard costing variances, CVP break-even, and India GST ITC reconciliation.',
    licenseAttribution: LICENSE_NOTICE,
    subjects: [
      {
        subjectKey: 'CMA_IN_S1',
        title: 'Cost Accounting & Indirect Tax',
        chapters: [
          {
            chapterKey: 'CMA_IN_CH1',
            title: 'CVP, Variances & GST ITC',
            lessons: [
              {
                lessonKey: 'CMA_IN_L1',
                title: 'Break-Even Point, P/V Ratio & Standard Cost Variances',
                notes:
                  'Break-even units equal Fixed Overhead divided by Contribution per unit. Material Price Variance = (SP - AP) * AQ.',
                revisionSummary:
                  'Use Marginal Costing for short-term CVP decisions and Absorption Costing for external inventory valuation.',
                linkedSimulationPath: '/modules/analysis',
                linkedSimulationLabel: 'Open Financial Analysis Lab',
              },
            ],
          },
        ],
      },
    ],
  },
  {
    courseCode: 'US_CMA_FPNA',
    track: 'US_CMA',
    title: 'US CMA — Planning, Budgeting, Forecasting & Capital Decisions',
    description:
      'Flexible budgeting, variance analysis, NPV/IRR capital budgeting, and internal controls.',
    licenseAttribution: LICENSE_NOTICE,
    subjects: [
      {
        subjectKey: 'US_CMA_S1',
        title: 'Decision Analysis & Investment Appraisal',
        chapters: [
          {
            chapterKey: 'US_CMA_CH1',
            title: 'NPV, IRR & Payback Evaluation',
            lessons: [
              {
                lessonKey: 'US_CMA_L1',
                title: 'Discounted Cash Flow Appraisal (NPV & IRR)',
                notes:
                  'Accept independent projects when NPV >= 0 or IRR > Hurdle Rate (Cost of Capital).',
                revisionSummary:
                  'NPV measures absolute wealth creation in currency; IRR measures percentage return.',
                linkedSimulationPath: '/modules/analysis',
                linkedSimulationLabel: 'Simulate NPV & IRR',
              },
            ],
          },
        ],
      },
    ],
  },
  {
    courseCode: 'CPA_AUD_FAR',
    track: 'CPA',
    title: 'US CPA — Auditing (AUD) & Financial Accounting (FAR)',
    description:
      'Audit planning, materiality, risk assessment, sampling, working papers, and cross-statement reconciliation.',
    licenseAttribution: LICENSE_NOTICE,
    subjects: [
      {
        subjectKey: 'CPA_AUD_S1',
        title: 'Audit Risk, Materiality & Evidence',
        chapters: [
          {
            chapterKey: 'CPA_AUD_CH1',
            title: 'Materiality & Audit Opinions',
            lessons: [
              {
                lessonKey: 'CPA_L1',
                title: 'Audit Risk Model, Sampling & Unmodified vs Modified Opinions',
                notes:
                  'Audit Risk = Inherent Risk * Control Risk * Detection Risk. Unadjusted misstatements above materiality that are pervasive require an Adverse opinion.',
                revisionSummary:
                  'Lower detection risk requires larger substantive sample sizes.',
                linkedSimulationPath: '/modules/audit',
                linkedSimulationLabel: 'Open Audit & Assurance Workspace',
              },
            ],
          },
        ],
      },
    ],
  },
  {
    courseCode: 'BCOM_CORE',
    track: 'B_COM',
    title: 'B.Com — Principles of Accounting & Trial Balance',
    description:
      'Foundational double-entry bookkeeping, journalizing, general ledger, trial balance, and year-end adjustments.',
    licenseAttribution: LICENSE_NOTICE,
    subjects: [
      {
        subjectKey: 'BCOM_S1',
        title: 'Financial Accounting Fundamentals',
        chapters: [
          {
            chapterKey: 'BCOM_CH1',
            title: 'Journal, Ledger & Trial Balance',
            lessons: [
              {
                lessonKey: 'BCOM_L1',
                title: 'Golden Rules & Accounting Equation Mastery',
                notes:
                  'Assets = Liabilities + Equity + (Income - Expenses). Every voucher must satisfy Total Debit = Total Credit.',
                revisionSummary:
                  'Practice posting vouchers and inspecting the resulting Trial Balance.',
                linkedSimulationPath: '/modules/vouchers',
                linkedSimulationLabel: 'Open Vouchers & Journals',
              },
            ],
          },
        ],
      },
    ],
  },
  {
    courseCode: 'MCOM_ADV',
    track: 'M_COM',
    title: 'M.Com — Corporate Accounting, Taxation & Financial Analysis',
    description:
      'Corporate tax computations (Current & Deferred Tax), ratio analysis (ROE/ROA/ROCE), and business ERP integration.',
    licenseAttribution: LICENSE_NOTICE,
    subjects: [
      {
        subjectKey: 'MCOM_S1',
        title: 'Corporate Tax & Performance Analysis',
        chapters: [
          {
            chapterKey: 'MCOM_CH1',
            title: 'Deferred Tax & Return Ratios',
            lessons: [
              {
                lessonKey: 'MCOM_L1',
                title: 'Temporary Differences (DTA/DTL) & ROCE Analysis',
                notes:
                  'Deductible temporary differences create Deferred Tax Assets (DTA); taxable temporary differences create Deferred Tax Liabilities (DTL).',
                revisionSummary:
                  'Always trace Current Tax and Deferred Tax back to accounting profit.',
                linkedSimulationPath: '/modules/taxation',
                linkedSimulationLabel: 'Open Compliance & Taxation',
              },
            ],
          },
        ],
      },
    ],
  },
  {
    courseCode: 'PRO_FIN_ERP',
    track: 'PROFESSIONAL_FINANCE',
    title: 'Professional Finance — Integrated ERP & Financial Controls',
    description:
      'Order-to-Cash, Procure-to-Pay, FIFO/Weighted Average inventory valuation, and treasury controls.',
    licenseAttribution: LICENSE_NOTICE,
    subjects: [
      {
        subjectKey: 'PRO_FIN_S1',
        title: 'Business Operations & Accounting Integration',
        chapters: [
          {
            chapterKey: 'PRO_FIN_CH1',
            title: 'Inventory Valuation & Subledger Reconciliation',
            lessons: [
              {
                lessonKey: 'PRO_L1',
                title: 'FIFO vs Weighted Average Stock Valuation & AR/AP Aging',
                notes:
                  'Operational billing, payroll, and fixed asset acquisitions automatically generate balanced General Ledger vouchers.',
                revisionSummary:
                  'Reconcile subledger receivables and payables against GL control accounts.',
                linkedSimulationPath: '/modules/business',
                linkedSimulationLabel: 'Open Business Management',
              },
            ],
          },
        ],
      },
    ],
  },
];

export const STARTER_ACADEMY_QUESTIONS: readonly AcademyQuestionDefinition[] = [
  {
    questionKey: 'Q_CA_1',
    courseCode: 'CA_FR_ADV',
    track: 'CA',
    questionType: 'MCQ',
    topicTag: 'Schedule III',
    prompt:
      'Which Schedule III Division applies to an Indian company preparing Ind AS financial statements (non-NBFC)?',
    options: ['Division I', 'Division II', 'Division III', 'Division IV'],
    correctAnswer: 'Division II',
    explanation:
      'Division II of Schedule III applies to companies whose financial statements are drawn up in compliance with Ind AS (other than NBFCs, which use Division III).',
    linkedSimulationPath: '/modules/schedule-iii',
  },
  {
    questionKey: 'Q_ACCA_1',
    courseCode: 'ACCA_SBR_18',
    track: 'ACCA',
    questionType: 'MCQ',
    topicTag: 'IFRS 18',
    prompt:
      'What is the mandatory effective date of IFRS 18 (Presentation and Disclosure in Financial Statements)?',
    options: [
      '1 January 2025',
      '1 January 2026',
      '1 January 2027',
      '1 April 2028',
    ],
    correctAnswer: '1 January 2027',
    explanation:
      'IFRS 18 applies for annual reporting periods beginning on or after 1 January 2027, with earlier application permitted.',
    linkedSimulationPath: '/modules/ifrs18',
  },
  {
    questionKey: 'Q_CMA_NUM_1',
    courseCode: 'CMA_IN_COST',
    track: 'CMA_INDIA',
    questionType: 'NUMERICAL',
    topicTag: 'Break-Even / CVP',
    prompt:
      'Fixed Overhead is 200,000, Selling Price per unit is 1,000, and Variable Cost per unit is 600. Calculate the Break-Even Point in units.',
    correctAnswer: '500',
    numericTolerance: 0,
    explanation:
      'Contribution per unit = 1,000 - 600 = 400. Break-Even Units = 200,000 / 400 = 500 units.',
    linkedSimulationPath: '/modules/analysis',
  },
  {
    questionKey: 'Q_CPA_CASE_1',
    courseCode: 'CPA_AUD_FAR',
    track: 'CPA',
    questionType: 'CASE_STUDY',
    topicTag: 'Audit Opinion',
    prompt:
      'Case Study: Unadjusted cutoff misstatements total 150,000 against overall materiality of 100,000 and are pervasive across revenue and receivables. Which audit opinion is required?',
    options: ['Unmodified', 'Qualified', 'Adverse', 'Disclaimer'],
    correctAnswer: 'Adverse',
    explanation:
      'Material AND pervasive misstatements require an Adverse audit opinion.',
    linkedSimulationPath: '/modules/audit',
  },
];

export interface SubmittedAnswer {
  questionKey: string;
  answer: string;
}

export interface GradedQuestionResult {
  questionKey: string;
  topicTag: string;
  isCorrect: boolean;
  submittedAnswer: string;
  correctAnswer: string;
  explanation: string;
}

export function evaluateAcademySubmission(
  questions: readonly AcademyQuestionDefinition[],
  submissions: readonly SubmittedAnswer[],
) {
  const answerMap = new Map(
    submissions.map((s) => [s.questionKey, s.answer.trim()]),
  );
  const results: GradedQuestionResult[] = [];
  let score = 0;
  const weakAreas = new Set<string>();

  for (const q of questions) {
    const submitted = answerMap.get(q.questionKey) ?? '';
    let isCorrect = false;
    if (q.questionType === 'NUMERICAL') {
      const numSub = Number(submitted);
      const numCor = Number(q.correctAnswer);
      const tol = q.numericTolerance ?? 0.01;
      isCorrect =
        submitted !== '' &&
        !Number.isNaN(numSub) &&
        Math.abs(numSub - numCor) <= tol;
    } else {
      isCorrect = submitted.toLowerCase() === q.correctAnswer.toLowerCase();
    }

    if (isCorrect) {
      score += 1;
    } else {
      weakAreas.add(q.topicTag);
    }

    results.push({
      questionKey: q.questionKey,
      topicTag: q.topicTag,
      isCorrect,
      submittedAnswer: submitted,
      correctAnswer: q.correctAnswer,
      explanation: q.explanation,
    });
  }

  const maxScore = questions.length;
  const percentage =
    maxScore > 0 ? Number(((score / maxScore) * 100).toFixed(2)) : 0;

  return {
    score,
    maxScore,
    percentage,
    weakAreas: Array.from(weakAreas),
    results,
  };
}
