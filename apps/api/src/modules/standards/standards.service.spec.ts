import { ConflictException, NotFoundException } from '@nestjs/common';
import { describe, expect, it } from 'vitest';
import type { PrismaService } from '../database/prisma.service';
import { StandardsService } from './standards.service';

describe('StandardsService', () => {
  it('rejects duplicate standard identifier', async () => {
    const mockPrisma = {
      standard: {
        findUnique: async () => ({ id: 'std-1', identifier: 'IAS 16' }),
      },
    } as unknown as PrismaService;

    const service = new StandardsService(mockPrisma);

    await expect(
      service.createStandard('user-1', {
        identifier: 'IAS 16',
        officialTitle: 'Property, Plant and Equipment',
        framework: 'IFRS',
        body: 'IAS',
        topic: 'PPE',
        currentVersion: '2022',
        effectiveDate: '2022-01-01',
        paragraphReference: 'IAS 16.7',
        publisher: 'IFRS Foundation',
        documentTitle: 'IAS 16',
        sourceVerificationStatus: 'IDENTIFIED',
        treatmentExplanation: 'Systematic depreciation.',
      }),
    ).rejects.toThrow(ConflictException);
  });

  it('throws NotFoundException when verifying unknown standard', async () => {
    const mockPrisma = {
      standard: { findUnique: async () => null },
    } as unknown as PrismaService;

    const service = new StandardsService(mockPrisma);

    await expect(
      service.updateVerificationStatus('missing-id', 'user-1', {
        sourceVerificationStatus: 'VERIFIED',
      }),
    ).rejects.toThrow(NotFoundException);
  });
});
