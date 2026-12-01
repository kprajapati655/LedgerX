import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  STARTER_VOUCHER_LAB_SCENARIOS,
  buildExtractionDraft,
  evaluateVoucherLabAttempt,
  type SourceDocumentType,
  type VoucherLabScenario,
} from '@ledgerx/accounting-core';
import type {
  SourceDocumentStatusCode,
  SourceDocumentSummary,
} from '@ledgerx/shared';
import type {
  CreateSourceDocumentInput,
  PostSourceDocumentInput,
  VerifyExtractionInput,
} from '@ledgerx/validation';
import { PrismaService } from '../database/prisma.service';

function mapSourceDocument(row: {
  id: string;
  entityId: string;
  documentType: string;
  labMode: string;
  documentNumber: string;
  counterparty: string;
  documentDate: Date;
  currency: string;
  subtotalMinor: bigint;
  taxMinor: bigint;
  totalMinor: bigint;
  extractionVerified: boolean;
  status: string;
  postedVoucherId: string | null;
  createdAt: Date;
}): SourceDocumentSummary {
  return {
    id: row.id,
    entityId: row.entityId,
    documentType: row.documentType,
    labMode: row.labMode,
    documentNumber: row.documentNumber,
    counterparty: row.counterparty,
    documentDate: row.documentDate.toISOString().slice(0, 10),
    currency: row.currency,
    subtotalMinor: Number(row.subtotalMinor),
    taxMinor: Number(row.taxMinor),
    totalMinor: Number(row.totalMinor),
    extractionVerified: row.extractionVerified,
    status: row.status as SourceDocumentStatusCode,
    postedVoucherId: row.postedVoucherId,
    createdAt: row.createdAt.toISOString(),
  };
}

@Injectable()
export class VoucherLabService {
  constructor(private readonly prisma: PrismaService) {}

  getScenarios(): readonly VoucherLabScenario[] {
    return STARTER_VOUCHER_LAB_SCENARIOS;
  }

  async listDocuments(
    organisationId: string,
    entityId: string,
  ): Promise<SourceDocumentSummary[]> {
    await this.assertEntityInOrg(organisationId, entityId);

    const rows = await this.prisma.sourceDocument.findMany({
      where: { entityId },
      orderBy: { createdAt: 'desc' },
    });

    return rows.map(mapSourceDocument);
  }

  async createDocument(
    organisationId: string,
    entityId: string,
    userId: string,
    input: CreateSourceDocumentInput,
  ): Promise<SourceDocumentSummary> {
    await this.assertEntityInOrg(organisationId, entityId);

    const draft = buildExtractionDraft({
      documentType: input.documentType as SourceDocumentType,
      documentNumber: input.documentNumber,
      counterparty: input.counterparty,
      documentDate: input.documentDate,
      currency: input.currency,
      subtotalMinor: input.subtotalMinor,
      taxMinor: input.taxMinor,
    });

    const created = await this.prisma.$transaction(async (tx) => {
      const doc = await tx.sourceDocument.create({
        data: {
          entityId,
          documentType: input.documentType,
          labMode: input.labMode,
          documentNumber: draft.documentNumber,
          counterparty: draft.counterparty,
          documentDate: new Date(`${draft.documentDate}T00:00:00.000Z`),
          currency: draft.currency,
          subtotalMinor: BigInt(draft.subtotalMinor),
          taxMinor: BigInt(draft.taxMinor),
          totalMinor: BigInt(draft.totalMinor),
          extractionVerified: false,
          status: 'EXTRACTED',
          createdById: userId,
        },
      });

      await tx.auditLog.create({
        data: {
          organisationId,
          userId,
          action: 'SOURCE_DOCUMENT_EXTRACTED',
          resourceType: 'SourceDocument',
          resourceId: doc.id,
          metadata: {
            entityId,
            documentType: doc.documentType,
            documentNumber: doc.documentNumber,
            extractionVerified: false,
          },
        },
      });

      return doc;
    });

    return mapSourceDocument(created);
  }

  async verifyExtraction(
    organisationId: string,
    entityId: string,
    documentId: string,
    userId: string,
    input: VerifyExtractionInput,
  ): Promise<SourceDocumentSummary> {
    await this.assertEntityInOrg(organisationId, entityId);

    const doc = await this.prisma.sourceDocument.findFirst({
      where: { id: documentId, entityId },
    });
    if (!doc) {
      throw new NotFoundException('Source document not found');
    }
    if (doc.status === 'POSTED') {
      throw new ConflictException('Posted source documents cannot be re-verified');
    }

    const totalMinor = input.subtotalMinor + input.taxMinor;

    const updated = await this.prisma.$transaction(async (tx) => {
      const saved = await tx.sourceDocument.update({
        where: { id: doc.id },
        data: {
          documentNumber: input.documentNumber,
          counterparty: input.counterparty,
          subtotalMinor: BigInt(input.subtotalMinor),
          taxMinor: BigInt(input.taxMinor),
          totalMinor: BigInt(totalMinor),
          extractionVerified: true,
          verifiedById: userId,
          verifiedAt: new Date(),
          status: 'VERIFIED',
        },
      });

      await tx.auditLog.create({
        data: {
          organisationId,
          userId,
          action: 'SOURCE_DOCUMENT_VERIFIED',
          resourceType: 'SourceDocument',
          resourceId: saved.id,
          metadata: {
            entityId,
            documentNumber: saved.documentNumber,
            totalMinor,
          },
        },
      });

      return saved;
    });

    return mapSourceDocument(updated);
  }

  async postDocumentToVoucher(
    organisationId: string,
    entityId: string,
    documentId: string,
    userId: string,
    input: PostSourceDocumentInput,
  ): Promise<SourceDocumentSummary> {
    await this.assertEntityInOrg(organisationId, entityId);

    const doc = await this.prisma.sourceDocument.findFirst({
      where: { id: documentId, entityId },
    });
    if (!doc) {
      throw new NotFoundException('Source document not found');
    }
    if (doc.status === 'POSTED' || doc.postedVoucherId) {
      throw new ConflictException('Source document has already been posted');
    }

    const evaluation = evaluateVoucherLabAttempt({
      extractionVerified: doc.extractionVerified,
      voucherType: input.voucherType,
      entryDate: input.entryDate,
      narration: input.narration,
      lines: input.lines,
    });

    if (!evaluation.canPost) {
      throw new BadRequestException(evaluation.issues.join('; '));
    }

    const period = await this.prisma.accountingPeriod.findFirst({
      where: {
        id: input.accountingPeriodId,
        financialYear: { entityId },
      },
    });
    if (!period) {
      throw new NotFoundException('Accounting period not found');
    }
    if (period.status !== 'OPEN') {
      throw new BadRequestException(
        `Cannot post into ${period.status} period "${period.label}"`,
      );
    }

    const totalDebitMinor = input.lines.reduce((acc, l) => acc + l.debitMinor, 0);
    const count = await this.prisma.voucher.count({
      where: { entityId, voucherType: input.voucherType },
    });
    const voucherNumber = `${input.voucherType.slice(0, 3).toUpperCase()}-${String(
      count + 1,
    ).padStart(5, '0')}`;
    const entryDate = new Date(`${input.entryDate}T00:00:00.000Z`);

    const postedDoc = await this.prisma.$transaction(async (tx) => {
      const voucher = await tx.voucher.create({
        data: {
          entityId,
          financialYearId: period.financialYearId,
          accountingPeriodId: period.id,
          voucherNumber,
          voucherType: input.voucherType,
          entryDate,
          narration: input.narration,
          status: 'POSTED',
          totalDebitMinor: BigInt(totalDebitMinor),
          totalCreditMinor: BigInt(totalDebitMinor),
          postedAt: new Date(),
          postedById: userId,
          createdById: userId,
          lines: {
            create: input.lines.map((line, idx) => ({
              lineNumber: idx + 1,
              accountId: line.accountId,
              debitMinor: BigInt(line.debitMinor),
              creditMinor: BigInt(line.creditMinor),
              narration: line.narration ?? null,
            })),
          },
        },
        include: { lines: true },
      });

      await tx.ledgerEntry.createMany({
        data: voucher.lines.map((line) => ({
          entityId,
          accountingPeriodId: period.id,
          accountId: line.accountId,
          voucherId: voucher.id,
          voucherLineId: line.id,
          entryDate,
          debitMinor: line.debitMinor,
          creditMinor: line.creditMinor,
        })),
      });

      const updatedDoc = await tx.sourceDocument.update({
        where: { id: doc.id },
        data: {
          status: 'POSTED',
          postedVoucherId: voucher.id,
        },
      });

      await tx.auditLog.create({
        data: {
          organisationId,
          userId,
          action: 'SOURCE_DOCUMENT_POSTED',
          resourceType: 'SourceDocument',
          resourceId: doc.id,
          metadata: {
            entityId,
            voucherId: voucher.id,
            voucherNumber: voucher.voucherNumber,
          },
        },
      });

      return updatedDoc;
    });

    return mapSourceDocument(postedDoc);
  }

  private async assertEntityInOrg(
    organisationId: string,
    entityId: string,
  ): Promise<void> {
    const entity = await this.prisma.entity.findFirst({
      where: { id: entityId, organisationId },
    });
    if (!entity) {
      throw new NotFoundException('Entity not found in organisation');
    }
  }
}
