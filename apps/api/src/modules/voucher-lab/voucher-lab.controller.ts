import { Body, Controller, Get, Param, Patch, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { VoucherLabScenario } from '@ledgerx/accounting-core';
import type { SourceDocumentSummary } from '@ledgerx/shared';
import {
  createSourceDocumentSchema,
  postSourceDocumentSchema,
  verifyExtractionSchema,
  type CreateSourceDocumentInput,
  type PostSourceDocumentInput,
  type VerifyExtractionInput,
} from '@ledgerx/validation';
import {
  CurrentUser,
  type AuthenticatedUserContext,
} from '../common/decorators/current-user.decorator';
import { RequirePermissions } from '../common/decorators/permissions.decorator';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { OrganisationRbacGuard } from '../common/guards/organisation-rbac.guard';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';
import { VoucherLabService } from './voucher-lab.service';

@ApiTags('voucher-lab')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, OrganisationRbacGuard)
@Controller('organisations/:organisationId/entities/:entityId/voucher-lab')
export class VoucherLabController {
  constructor(private readonly voucherLabService: VoucherLabService) {}

  @Get('scenarios')
  @RequirePermissions('voucher:read')
  @ApiOperation({ summary: 'List starter Voucher Lab simulation scenarios' })
  getScenarios(): readonly VoucherLabScenario[] {
    return this.voucherLabService.getScenarios();
  }

  @Get('documents')
  @RequirePermissions('voucher:read')
  @ApiOperation({ summary: 'List source documents in entity Voucher Lab' })
  listDocuments(
    @Param('organisationId') organisationId: string,
    @Param('entityId') entityId: string,
  ): Promise<SourceDocumentSummary[]> {
    return this.voucherLabService.listDocuments(organisationId, entityId);
  }

  @Post('documents')
  @RequirePermissions('voucher:create')
  @ApiOperation({ summary: 'Create source document extraction draft (unverified)' })
  createDocument(
    @Param('organisationId') organisationId: string,
    @Param('entityId') entityId: string,
    @CurrentUser() user: AuthenticatedUserContext,
    @Body(new ZodValidationPipe(createSourceDocumentSchema))
    body: CreateSourceDocumentInput,
  ): Promise<SourceDocumentSummary> {
    return this.voucherLabService.createDocument(
      organisationId,
      entityId,
      user.id,
      body,
    );
  }

  @Patch('documents/:documentId/verify')
  @RequirePermissions('voucher:create')
  @ApiOperation({ summary: 'Verify extracted source document data before posting' })
  verifyExtraction(
    @Param('organisationId') organisationId: string,
    @Param('entityId') entityId: string,
    @Param('documentId') documentId: string,
    @CurrentUser() user: AuthenticatedUserContext,
    @Body(new ZodValidationPipe(verifyExtractionSchema))
    body: VerifyExtractionInput,
  ): Promise<SourceDocumentSummary> {
    return this.voucherLabService.verifyExtraction(
      organisationId,
      entityId,
      documentId,
      user.id,
      body,
    );
  }

  @Post('documents/:documentId/post')
  @RequirePermissions('voucher:post')
  @ApiOperation({ summary: 'Post a verified source document into Vouchers and General Ledger' })
  postDocument(
    @Param('organisationId') organisationId: string,
    @Param('entityId') entityId: string,
    @Param('documentId') documentId: string,
    @CurrentUser() user: AuthenticatedUserContext,
    @Body(new ZodValidationPipe(postSourceDocumentSchema))
    body: PostSourceDocumentInput,
  ): Promise<SourceDocumentSummary> {
    return this.voucherLabService.postDocumentToVoucher(
      organisationId,
      entityId,
      documentId,
      user.id,
      body,
    );
  }
}
