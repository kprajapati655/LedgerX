import { Body, Controller, Get, Param, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { AdjustmentScheduleSummary } from '@ledgerx/shared';
import {
  createAdjustmentScheduleSchema,
  runAdjustmentSchema,
  type CreateAdjustmentScheduleInput,
  type RunAdjustmentInput,
} from '@ledgerx/validation';
import {
  CurrentUser,
  type AuthenticatedUserContext,
} from '../common/decorators/current-user.decorator';
import { RequirePermissions } from '../common/decorators/permissions.decorator';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { OrganisationRbacGuard } from '../common/guards/organisation-rbac.guard';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';
import { AdjustmentsService } from './adjustments.service';

@ApiTags('adjustments')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, OrganisationRbacGuard)
@Controller('organisations/:organisationId/entities/:entityId/adjustments')
export class AdjustmentsController {
  constructor(private readonly adjustmentsService: AdjustmentsService) {}

  @Get()
  @RequirePermissions('adjustment:read')
  @ApiOperation({ summary: 'List accounting adjustment schedules and execution history' })
  list(
    @Param('organisationId') organisationId: string,
    @Param('entityId') entityId: string,
  ): Promise<AdjustmentScheduleSummary[]> {
    return this.adjustmentsService.listSchedules(organisationId, entityId);
  }

  @Post()
  @RequirePermissions('adjustment:manage')
  @ApiOperation({ summary: 'Create an accounting adjustment schedule' })
  create(
    @Param('organisationId') organisationId: string,
    @Param('entityId') entityId: string,
    @CurrentUser() user: AuthenticatedUserContext,
    @Body(new ZodValidationPipe(createAdjustmentScheduleSchema))
    body: CreateAdjustmentScheduleInput,
  ): Promise<AdjustmentScheduleSummary> {
    return this.adjustmentsService.createSchedule(
      organisationId,
      entityId,
      user.id,
      body,
    );
  }

  @Post(':scheduleId/run')
  @RequirePermissions('adjustment:post')
  @ApiOperation({ summary: 'Execute adjustment for an open period and post ADJUSTMENT voucher' })
  runForPeriod(
    @Param('organisationId') organisationId: string,
    @Param('entityId') entityId: string,
    @Param('scheduleId') scheduleId: string,
    @CurrentUser() user: AuthenticatedUserContext,
    @Body(new ZodValidationPipe(runAdjustmentSchema)) body: RunAdjustmentInput,
  ): Promise<AdjustmentScheduleSummary> {
    return this.adjustmentsService.runAdjustmentForPeriod(
      organisationId,
      entityId,
      scheduleId,
      user.id,
      body,
    );
  }
}
