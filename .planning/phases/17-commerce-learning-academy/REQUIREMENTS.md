# Milestone 15 Requirements — Phase 17: Commerce Learning Academy

Scoped strictly to **Phase 17** per `MASTER_SPEC.md` (PART 17, 19, 20, 21, 22, 23).

## Phase 17: Commerce Learning Academy

- [x] **P17-01 (Pure Academy Curriculum & Assessment Engine):** Implement original LedgerX-authored curriculum across all 8 tracks (`CA`, `ACCA`, `CMA_INDIA`, `US_CMA`, `CPA`, `B_COM`, `M_COM`, `PROFESSIONAL_FINANCE`) with Course → Subject → Chapter → Lesson → Notes hierarchy, MCQ/Numerical/Case Study question bank, deterministic mock test & numerical grader, and simulation links in `@ledgerx/accounting-core`, plus shared contracts (`@ledgerx/shared`), Zod schemas (`@ledgerx/validation`), and unit tests.
- [x] **P17-02 (Academy Schema, Migration & API Module):** Add `LearningCourse`, `LearningQuestion`, `LearningProgress`, and `ExamAttempt` models to `apps/api/prisma/schema.prisma`, apply migration `add_phase17_learning_academy`, and implement `LearningModule` (`/learning/courses`, `/questions`, `/progress`, `/attempts`) with starter curriculum seeding, performance tracking, and unit tests.
- [x] **P17-03 (Commerce Learning Academy Frontend UI & Verification):** Build `LearningAcademyPage` (`/modules/learning`) with Courses/Subjects/Chapters/Lessons, Practice/Mock Tests (MCQ/Numerical/Case Studies), Revision/Notes, and Performance/Progress tracking + simulation deep-links and copyright attribution, plus component tests and full workspace `build`, `typecheck`, and `test` verification.

## Out of Scope (Deferred to Phase 18+)
- Multi-Entity, FX, Consolidation & Global Capabilities (Phase 18)
- Production Security & Deployment (Phase 19)
