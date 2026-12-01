import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import type { AcademySubject } from '@ledgerx/accounting-core';
import { Badge, Button, EmptyState, PageHeader, Panel } from '@ledgerx/ui';
import { useAuth } from '../../hooks/useAuth';
import { accountingService } from '../../services/accountingService';

type AcademyTab = 'courses' | 'exams' | 'progress';

const TRACKS = [
  { code: '', label: 'All Tracks' },
  { code: 'CA', label: 'CA' },
  { code: 'ACCA', label: 'ACCA' },
  { code: 'CMA_INDIA', label: 'CMA India' },
  { code: 'US_CMA', label: 'US CMA' },
  { code: 'CPA', label: 'CPA' },
  { code: 'B_COM', label: 'B.Com' },
  { code: 'M_COM', label: 'M.Com' },
  { code: 'PROFESSIONAL_FINANCE', label: 'Professional Finance' },
] as const;

export function LearningAcademyPage() {
  const { isAuthenticated } = useAuth();
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState<AcademyTab>('courses');
  const [trackFilter, setTrackFilter] = useState('');
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [notesDraft, setNotesDraft] = useState<Record<string, string>>({});

  const coursesQuery = useQuery({
    queryKey: ['learning-courses', trackFilter],
    queryFn: () =>
      accountingService.listLearningCourses(trackFilter || undefined),
    enabled: isAuthenticated,
  });

  const questionsQuery = useQuery({
    queryKey: ['learning-questions', trackFilter],
    queryFn: () =>
      accountingService.listLearningQuestions(trackFilter || undefined),
    enabled: isAuthenticated,
  });

  const progressQuery = useQuery({
    queryKey: ['learning-progress'],
    queryFn: () => accountingService.listLearningProgress(),
    enabled: isAuthenticated,
  });

  const attemptsQuery = useQuery({
    queryKey: ['learning-attempts'],
    queryFn: () => accountingService.listExamAttempts(),
    enabled: isAuthenticated,
  });

  const saveProgressMutation = useMutation({
    mutationFn: (params: {
      courseCode: string;
      lessonKey: string;
      completed: boolean;
      personalNotes: string;
    }) => accountingService.upsertLearningProgress(params),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['learning-progress'] });
    },
  });

  const submitExamMutation = useMutation({
    mutationFn: () => {
      const questions = questionsQuery.data ?? [];
      return accountingService.submitExamAttempt({
        courseCode: trackFilter || 'ALL',
        mode: 'MOCK_TEST',
        answers: questions.map((q) => ({
          questionKey: q.questionKey,
          answer: answers[q.questionKey] ?? '',
        })),
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['learning-attempts'] });
    },
  });

  if (!isAuthenticated) {
    return (
      <div className="space-y-6">
        <PageHeader
          title="Commerce Learning Academy"
          description="Structured CA, ACCA, CMA India, US CMA, CPA, B.Com, M.Com, and Professional Finance tracks integrated with live accounting simulations."
        />
        <EmptyState
          title="Sign in to access Commerce Learning Academy"
          description="Authenticate to track lesson progress, save revision notes, and take MCQ/Numerical mock tests."
        />
      </div>
    );
  }

  const progressMap = new Map(
    (progressQuery.data ?? []).map((p) => [p.lessonKey, p]),
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title="Commerce Learning Academy"
        description="Courses, subjects, chapters, lessons, revision notes, MCQs, numericals, case studies, mock tests, and practical LedgerX simulations."
      />

      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-3">
        <div className="flex flex-wrap gap-2">
          {(
            [
              ['courses', 'Courses, Lessons & Simulations'],
              ['exams', 'Practice, Numericals & Mock Tests'],
              ['progress', 'Progress, Revision & Performance'],
            ] as const
          ).map(([tabKey, label]) => (
            <button
              key={tabKey}
              type="button"
              onClick={() => setActiveTab(tabKey)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium ${
                activeTab === tabKey
                  ? 'bg-slate-900 text-white'
                  : 'border border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <select
          value={trackFilter}
          onChange={(e) => setTrackFilter(e.target.value)}
          className="rounded-md border border-slate-300 px-2.5 py-1.5 text-xs"
        >
          {TRACKS.map((t) => (
            <option key={t.code} value={t.code}>
              {t.label}
            </option>
          ))}
        </select>
      </div>

      {activeTab === 'courses' ? (
        <div className="space-y-4">
          {(coursesQuery.data ?? []).map((course) => {
            const subjects = Array.isArray(course.subjectsJson)
              ? (course.subjectsJson as AcademySubject[])
              : [];
            return (
              <Panel key={course.id} title={course.title}>
                <div className="space-y-3 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-slate-600">{course.description}</p>
                    <Badge tone="neutral">{course.track}</Badge>
                  </div>
                  <div className="rounded bg-slate-50 px-2.5 py-1.5 text-[11px] text-slate-500">
                    {course.licenseAttribution}
                  </div>

                  {subjects.map((sub) =>
                    sub.chapters.map((ch) =>
                      ch.lessons.map((lesson) => {
                        const saved = progressMap.get(lesson.lessonKey);
                        const isDone = saved?.completed ?? false;
                        const noteVal =
                          notesDraft[lesson.lessonKey] ??
                          saved?.personalNotes ??
                          '';
                        return (
                          <div
                            key={lesson.lessonKey}
                            className="space-y-2 rounded border border-slate-200 p-3"
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div className="font-semibold text-slate-900">
                                {sub.title} / {ch.title} — {lesson.title}
                              </div>
                              <div className="flex items-center gap-2">
                                <Link
                                  to={lesson.linkedSimulationPath}
                                  className="rounded border border-slate-300 px-2.5 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-50"
                                >
                                  {lesson.linkedSimulationLabel}
                                </Link>
                                <Badge tone={isDone ? 'success' : 'neutral'}>
                                  {isDone ? 'COMPLETED' : 'IN PROGRESS'}
                                </Badge>
                              </div>
                            </div>
                            <p className="text-slate-700">{lesson.notes}</p>
                            <p className="rounded bg-amber-50 px-2.5 py-1.5 text-amber-900">
                              Revision Key: {lesson.revisionSummary}
                            </p>
                            <div className="flex flex-wrap gap-2">
                              <input
                                value={noteVal}
                                onChange={(e) =>
                                  setNotesDraft((prev) => ({
                                    ...prev,
                                    [lesson.lessonKey]: e.target.value,
                                  }))
                                }
                                placeholder="Personal study notes..."
                                className="flex-1 rounded border border-slate-300 px-2.5 py-1"
                              />
                              <Button
                                variant="secondary"
                                onClick={() =>
                                  saveProgressMutation.mutate({
                                    courseCode: course.courseCode,
                                    lessonKey: lesson.lessonKey,
                                    completed: !isDone,
                                    personalNotes: noteVal,
                                  })
                                }
                              >
                                {isDone ? 'Save Notes' : 'Mark Complete & Save'}
                              </Button>
                            </div>
                          </div>
                        );
                      }),
                    ),
                  )}
                </div>
              </Panel>
            );
          })}
        </div>
      ) : null}

      {activeTab === 'exams' ? (
        <Panel title="Mock Test & Numerical / Case Study Practice">
          <div className="space-y-4 text-xs">
            {(questionsQuery.data ?? []).map((q) => (
              <div
                key={q.questionKey}
                className="space-y-2 rounded border border-slate-200 p-3"
              >
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-slate-900">
                    [{q.track} | {q.questionType}] {q.topicTag}
                  </span>
                  <Link
                    to={q.linkedSimulationPath}
                    className="text-[11px] text-slate-600 underline"
                  >
                    Practice in Simulation
                  </Link>
                </div>
                <p className="text-slate-800">{q.prompt}</p>
                {q.options.length > 0 ? (
                  <div className="flex flex-wrap gap-2">
                    {q.options.map((opt) => (
                      <button
                        key={opt}
                        type="button"
                        onClick={() =>
                          setAnswers((prev) => ({
                            ...prev,
                            [q.questionKey]: opt,
                          }))
                        }
                        className={`rounded border px-2.5 py-1 ${
                          answers[q.questionKey] === opt
                            ? 'border-slate-900 bg-slate-900 text-white'
                            : 'border-slate-300 bg-white text-slate-700'
                        }`}
                      >
                        {opt}
                      </button>
                    ))}
                  </div>
                ) : (
                  <input
                    value={answers[q.questionKey] ?? ''}
                    onChange={(e) =>
                      setAnswers((prev) => ({
                        ...prev,
                        [q.questionKey]: e.target.value,
                      }))
                    }
                    placeholder="Enter numerical answer..."
                    className="w-48 rounded border border-slate-300 px-2.5 py-1 tabular-nums"
                  />
                )}
              </div>
            ))}

            <Button
              onClick={() => submitExamMutation.mutate()}
              disabled={
                submitExamMutation.isPending ||
                (questionsQuery.data ?? []).length === 0
              }
            >
              Submit Mock Test & Grade
            </Button>

            {submitExamMutation.data ? (
              <div className="space-y-2 rounded border border-slate-200 bg-slate-50 p-3">
                <div className="font-semibold text-slate-900">
                  Score: {submitExamMutation.data.attempt.score} /{' '}
                  {submitExamMutation.data.attempt.maxScore} (
                  {submitExamMutation.data.attempt.percentage}%)
                </div>
                {submitExamMutation.data.results.map((r) => (
                  <div key={r.questionKey} className="text-slate-700">
                    <strong>{r.topicTag}:</strong>{' '}
                    {r.isCorrect ? 'Correct' : `Incorrect (Ans: ${r.correctAnswer})`}{' '}
                    — {r.explanation}
                  </div>
                ))}
              </div>
            ) : null}
          </div>
        </Panel>
      ) : null}

      {activeTab === 'progress' ? (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <Panel title="Lesson Completion & Revision Notes">
            <div className="space-y-2 text-xs">
              {(progressQuery.data ?? []).map((p) => (
                <div
                  key={p.id}
                  className="flex items-center justify-between rounded border border-slate-200 p-2.5"
                >
                  <div>
                    <div className="font-medium text-slate-900">
                      {p.courseCode} — {p.lessonKey}
                    </div>
                    <div className="text-slate-500">
                      {p.personalNotes || 'No personal notes'}
                    </div>
                  </div>
                  <Badge tone={p.completed ? 'success' : 'neutral'}>
                    {p.completed ? 'COMPLETED' : 'SAVED'}
                  </Badge>
                </div>
              ))}
            </div>
          </Panel>

          <Panel title="Exam Performance History">
            <div className="space-y-2 text-xs">
              {(attemptsQuery.data ?? []).map((att) => (
                <div
                  key={att.id}
                  className="flex items-center justify-between rounded border border-slate-200 p-2.5"
                >
                  <div>
                    <div className="font-medium text-slate-900">
                      [{att.mode}] {att.courseCode} — {att.score}/{att.maxScore} (
                      {att.percentage}%)
                    </div>
                    <div className="text-slate-500">
                      Revision Focus:{' '}
                      {att.weakAreas.length > 0
                        ? att.weakAreas.join(', ')
                        : 'All topics mastered'}
                    </div>
                  </div>
                  <Badge tone={att.percentage >= 70 ? 'success' : 'warning'}>
                    {att.percentage}%
                  </Badge>
                </div>
              ))}
            </div>
          </Panel>
        </div>
      ) : null}
    </div>
  );
}
