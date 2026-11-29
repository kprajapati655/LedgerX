import { BadRequestException } from '@nestjs/common';
import { describe, expect, it } from 'vitest';
import { generateMonthlyPeriods } from './entities.service';

describe('generateMonthlyPeriods', () => {
  it('generates 12 monthly periods for an Indian financial year (Apr-Mar)', () => {
    const periods = generateMonthlyPeriods('2026-04-01', '2027-03-31');

    expect(periods).toHaveLength(12);
    expect(periods[0]?.periodNumber).toBe(1);
    expect(periods[0]?.startDate.toISOString().slice(0, 10)).toBe('2026-04-01');
    expect(periods[0]?.endDate.toISOString().slice(0, 10)).toBe('2026-04-30');
    expect(periods[11]?.periodNumber).toBe(12);
    expect(periods[11]?.startDate.toISOString().slice(0, 10)).toBe('2027-03-01');
    expect(periods[11]?.endDate.toISOString().slice(0, 10)).toBe('2027-03-31');
  });

  it('rejects endDate on or before startDate', () => {
    expect(() => generateMonthlyPeriods('2026-04-01', '2026-04-01')).toThrow(
      BadRequestException,
    );
  });
});
