import { Body, Controller, Get, Param, Post, Put, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import type { FinancialStatementPackage } from '@ledgerx/reporting-core';
import type { AccountMappingSummary, DisclosureNoteSummary } from '@ledgerx/shared';
import {
  upsertAccountMappingSchema,
  upsertDisclosureNoteSchema,
  type UpsertAccountMappingInput,
  type UpsertDisclosureNoteInput,
} from '@ledgerx/validation';
import {
  CurrentUser,
  type AuthenticatedUserContext,
} from '../common/decorators/current-user.decorator';
import { RequirePermissions } from '../common/decorators/permissions.decorator';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { OrganisationRbacGuard } from '../common/guards/organisation-rbac.guard';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';
import { FinancialStatementsService } from './financial-statements.service';

@ApiTags('financial-statements')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, OrganisationRbacGuard)
@Controller('organisations/:organisationId/entities/:entityId/financial-statements')
export class FinancialStatementsController {
  constructor(private readonly fsService: FinancialStatementsService) {}

  @Get('studio')
  @RequirePermissions('reporting:read')
  @ApiOperation({ summary: 'Generate 5-statement Financial Statement Studio package' })
  @ApiQuery({ name: 'asOfDate', required: false })
  getStudio(
    @Param('organisationId') organisationId: string,
    @Param('entityId') entityId: string,
    @Query('asOfDate') asOfDate?: string,
  ): Promise<FinancialStatementPackage> {
    return this.fsService.getStudioPackage(organisationId, entityId, asOfDate);
  }

  @Get('mappings')
  @RequirePermissions('reporting:read')
  @ApiOperation({ summary: 'List explicit account-to-statement line mappings' })
  listMappings(
    @Param('organisationId') organisationId: string,
    @Param('entityId') entityId: string,
  ): Promise<AccountMappingSummary[]> {
    return this.fsService.listMappings(organisationId, entityId);
  }

  @Put('mappings')
  @RequirePermissions('reporting:manage')
  @ApiOperation({ summary: 'Configure account-to-statement line mapping' })
  upsertMapping(
    @Param('organisationId') organisationId: string,
    @Param('entityId') entityId: string,
    @CurrentUser() user: AuthenticatedUserContext,
    @Body(new ZodValidationPipe(upsertAccountMappingSchema))
    body: UpsertAccountMappingInput,
  ): Promise<AccountMappingSummary> {
    return this.fsService.upsertMapping(organisationId, entityId, user.id, body);
  }

  @Post('notes')
  @RequirePermissions('reporting:manage')
  @ApiOperation({ summary: 'Create or update a Disclosure Note to Accounts' })
  upsertNote(
    @Param('organisationId') organisationId: string,
    @Param('entityId') entityId: string,
    @CurrentUser() user: AuthenticatedUserContext,
    @Body(new ZodValidationPipe(upsertDisclosureNoteSchema))
    body: UpsertDisclosureNoteInput,
  ): Promise<DisclosureNoteSummary> {
    return this.fsService.upsertNote(organisationId, entityId, user.id, body);
  }
}
