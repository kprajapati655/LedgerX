import { Body, Controller, Get, Param, Post, Put, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import type { Ifrs18StatementPackage } from '@ledgerx/reporting-core';
import type { Ifrs18ConfigSummary } from '@ledgerx/shared';
import {
  createIfrs18MpmSchema,
  upsertIfrs18ClassificationSchema,
  upsertIfrs18ConfigSchema,
  type CreateIfrs18MpmInput,
  type UpsertIfrs18ClassificationInput,
  type UpsertIfrs18ConfigInput,
} from '@ledgerx/validation';
import {
  CurrentUser,
  type AuthenticatedUserContext,
} from '../common/decorators/current-user.decorator';
import { RequirePermissions } from '../common/decorators/permissions.decorator';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { OrganisationRbacGuard } from '../common/guards/organisation-rbac.guard';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';
import { Ifrs18Service } from './ifrs18.service';

@ApiTags('ifrs18')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, OrganisationRbacGuard)
@Controller('organisations/:organisationId/entities/:entityId/ifrs18')
export class Ifrs18Controller {
  constructor(private readonly ifrs18Service: Ifrs18Service) {}

  @Get('config')
  @RequirePermissions('reporting:read')
  @ApiOperation({ summary: 'Get entity IFRS 18 early application and transition config' })
  getConfig(
    @Param('organisationId') organisationId: string,
    @Param('entityId') entityId: string,
  ): Promise<Ifrs18ConfigSummary | null> {
    return this.ifrs18Service.getConfig(organisationId, entityId);
  }

  @Put('config')
  @RequirePermissions('reporting:manage')
  @ApiOperation({ summary: 'Update entity IFRS 18 early application and transition config' })
  upsertConfig(
    @Param('organisationId') organisationId: string,
    @Param('entityId') entityId: string,
    @CurrentUser() user: AuthenticatedUserContext,
    @Body(new ZodValidationPipe(upsertIfrs18ConfigSchema))
    body: UpsertIfrs18ConfigInput,
  ): Promise<Ifrs18ConfigSummary> {
    return this.ifrs18Service.upsertConfig(
      organisationId,
      entityId,
      user.id,
      body,
    );
  }

  @Put('classifications')
  @RequirePermissions('reporting:manage')
  @ApiOperation({ summary: 'Classify account into IFRS 18 category & disaggregation group' })
  upsertClassification(
    @Param('organisationId') organisationId: string,
    @Param('entityId') entityId: string,
    @CurrentUser() user: AuthenticatedUserContext,
    @Body(new ZodValidationPipe(upsertIfrs18ClassificationSchema))
    body: UpsertIfrs18ClassificationInput,
  ) {
    return this.ifrs18Service.upsertClassification(
      organisationId,
      entityId,
      user.id,
      body,
    );
  }

  @Post('mpms')
  @RequirePermissions('reporting:manage')
  @ApiOperation({ summary: 'Define a Management-Defined Performance Measure (MPM)' })
  createMpm(
    @Param('organisationId') organisationId: string,
    @Param('entityId') entityId: string,
    @CurrentUser() user: AuthenticatedUserContext,
    @Body(new ZodValidationPipe(createIfrs18MpmSchema))
    body: CreateIfrs18MpmInput,
  ) {
    return this.ifrs18Service.createMpm(organisationId, entityId, user.id, body);
  }

  @Get('statement')
  @RequirePermissions('reporting:read')
  @ApiOperation({ summary: 'Generate IFRS 18 Statement of Profit or Loss & MPM reconciliations' })
  @ApiQuery({ name: 'periodStartDate', required: false })
  @ApiQuery({ name: 'asOfDate', required: false })
  generateStatement(
    @Param('organisationId') organisationId: string,
    @Param('entityId') entityId: string,
    @Query('periodStartDate') periodStartDate?: string,
    @Query('asOfDate') asOfDate?: string,
  ): Promise<Ifrs18StatementPackage> {
    return this.ifrs18Service.generateStatement(
      organisationId,
      entityId,
      periodStartDate,
      asOfDate,
    );
  }
}
