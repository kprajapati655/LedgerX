import { assertSafeMinorUnits, sumMinorUnits } from './money.js';
import type { VoucherType } from './types.js';

export interface JournalLine {
  accountId: string;
  debitMinor: number;
  creditMinor: number;
  narration?: string;
}

export interface JournalEntryDraft {
  voucherType: VoucherType;
  entryDate: string;
  narration: string;
  lines: readonly JournalLine[];
}

export interface JournalBalanceSummary {
  totalDebitMinor: number;
  totalCreditMinor: number;
  differenceMinor: number;
  isBalanced: boolean;
}

export class JournalValidationError extends Error {
  readonly issues: readonly string[];

  constructor(issues: readonly string[]) {
    super(`Journal validation failed: ${issues.join('; ')}`);
    this.name = 'JournalValidationError';
    this.issues = issues;
  }
}

export function summarizeJournalBalance(lines: readonly JournalLine[]): JournalBalanceSummary {
  const totalDebitMinor = sumMinorUnits(lines.map((line) => line.debitMinor));
  const totalCreditMinor = sumMinorUnits(lines.map((line) => line.creditMinor));
  const differenceMinor = totalDebitMinor - totalCreditMinor;

  return {
    totalDebitMinor,
    totalCreditMinor,
    differenceMinor,
    isBalanced: differenceMinor === 0,
  };
}

/**
 * Validates double-entry invariants for a journal entry draft.
 * Enforces TOTAL DEBIT === TOTAL CREDIT using exact integer minor units.
 */
export function validateJournalEntry(entry: JournalEntryDraft): JournalBalanceSummary {
  const issues: string[] = [];

  if (entry.narration.trim().length === 0) {
    issues.push('Journal narration is required');
  }

  if (entry.lines.length < 2) {
    issues.push('A double-entry journal must contain at least 2 lines');
  }

  entry.lines.forEach((line, index) => {
    const lineLabel = `Line ${index + 1}`;
    if (line.accountId.trim().length === 0) {
      issues.push(`${lineLabel}: accountId is required`);
    }

    try {
      assertSafeMinorUnits(line.debitMinor, `${lineLabel} debitMinor`);
    } catch (error) {
      issues.push(error instanceof Error ? error.message : `${lineLabel}: invalid debitMinor`);
    }

    try {
      assertSafeMinorUnits(line.creditMinor, `${lineLabel} creditMinor`);
    } catch (error) {
      issues.push(error instanceof Error ? error.message : `${lineLabel}: invalid creditMinor`);
    }

    if (line.debitMinor > 0 && line.creditMinor > 0) {
      issues.push(`${lineLabel}: cannot have both debit and credit amounts`);
    }

    if (line.debitMinor === 0 && line.creditMinor === 0) {
      issues.push(`${lineLabel}: either debitMinor or creditMinor must be greater than zero`);
    }
  });

  if (issues.length > 0) {
    throw new JournalValidationError(issues);
  }

  const summary = summarizeJournalBalance(entry.lines);

  if (summary.totalDebitMinor === 0 || summary.totalCreditMinor === 0) {
    throw new JournalValidationError(['Journal totals must be greater than zero']);
  }

  if (!summary.isBalanced) {
    throw new JournalValidationError([
      `Unbalanced entry: total debit (${summary.totalDebitMinor}) !== total credit (${summary.totalCreditMinor})`,
    ]);
  }

  return summary;
}

/**
 * Generates controlled reversal lines by swapping debit and credit amounts
 * on every line. Posted entries are never silently deleted or mutated.
 */
export function buildReversalLines(lines: readonly JournalLine[]): JournalLine[] {
  return lines.map((line) => ({
    accountId: line.accountId,
    debitMinor: line.creditMinor,
    creditMinor: line.debitMinor,
    narration: line.narration ? `Reversal: ${line.narration}` : 'Reversal',
  }));
}
