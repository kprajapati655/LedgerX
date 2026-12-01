import { describe, expect, it } from 'vitest';
import {
  STARTER_STANDARDS_CATALOG,
  compareFrameworksByTopic,
  compareStandardVersions,
  searchStandards,
} from '../index.js';

describe('standards-core: catalogue, search & comparisons', () => {
  it('defaults starter standards to IDENTIFIED (not verified) per PART 7 integrity rule', () => {
    expect(STARTER_STANDARDS_CATALOG.length).toBeGreaterThanOrEqual(8);
    for (const std of STARTER_STANDARDS_CATALOG) {
      expect(std.sourceVerificationStatus).toBe('IDENTIFIED');
      expect(std.officialSource.publisher.length).toBeGreaterThan(0);
    }
  });

  it('searches standards by identifier, paragraph reference, and framework', () => {
    const byParagraph = searchStandards(STARTER_STANDARDS_CATALOG, {
      query: '16.20A',
    });
    expect(byParagraph.map((s) => s.identifier)).toContain('IAS 16');
    expect(byParagraph.map((s) => s.identifier)).toContain('Ind AS 16');

    const usGaapRevenue = searchStandards(STARTER_STANDARDS_CATALOG, {
      query: 'Revenue',
      framework: 'US_GAAP',
    });
    expect(usGaapRevenue.map((s) => s.identifier)).toEqual(['ASC 606']);
  });

  it('compares IFRS, Ind AS, and US GAAP side-by-side by topic', () => {
    const rows = compareFrameworksByTopic(STARTER_STANDARDS_CATALOG, 'Revenue');
    expect(rows).toHaveLength(1);
    expect(rows[0]?.ifrs.map((s) => s.identifier)).toContain('IFRS 15');
    expect(rows[0]?.indAs.map((s) => s.identifier)).toContain('Ind AS 115');
    expect(rows[0]?.usGaap.map((s) => s.identifier)).toContain('ASC 606');
  });

  it('diffs two standard versions accurately', () => {
    const base = STARTER_STANDARDS_CATALOG[0]!.versions[0]!;
    const amended = {
      ...base,
      version: '2027',
      effectiveDate: '2027-01-01',
      amendmentSummary: 'Superseded by IFRS 18 presentation structure.',
    };
    const diff = compareStandardVersions(base, amended);
    expect(diff.changedFields.map((c) => c.field)).toContain('effectiveDate');
    expect(diff.changedFields.map((c) => c.field)).toContain('amendmentSummary');
  });
});
