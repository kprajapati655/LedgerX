import { Body, Controller, Get, Param, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  addConsolidationMemberSchema,
  createConsolidationGroupSchema,
  createFxRateSchema,
  createIntercompanySchema,
  type AddConsolidationMemberInput,
  type CreateConsolidationGroupInput,
  type CreateFxRateInput,
  type CreateIntercompanyInput,
} from '@ledgerx/validation';
import {
  CurrentUser,
  type AuthenticatedUserContext,
} from '../common/decorators/current-user.decorator';
import { RequirePermissions } from '../common/decorators/permissions.decorator';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { OrganisationRbacGuard } from '../common/guards/organisation-rbac.guard';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';
import { ConsolidationService } from './consolidation.service';

@ApiTags('consolidation')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, OrganisationRbacGuard)
@Controller('organisations/:organisationId/consolidation')
export class ConsolidationController {
  constructor(private readonly consolidationService: ConsolidationService) {}

  @Get('fx-rates')
  @RequirePermissions('audit:read')
  @ApiOperation({ summary: 'List organisation FX closing and average rates' })
  listFxRates(@Param('organisationId') organisationId: string) {
    return this.consolidationService.listFxRates(organisationId);
  }

  @Post('fx-rates')
  @RequirePermissions('voucher:create')
  @ApiOperation({ summary: 'Upsert FX closing and average rate pair' })
  createFxRate(
    @Param('organisationId') organisationId: string,
    @Body(new ZodValidationPipe(createFxRateSchema)) body: CreateFxRateInput,
  ) {
    return this.consolidationService.createFxRate(organisationId, body);
  }

  @Get('groups')
  @RequirePermissions('audit:read')
  @ApiOperation({ summary: 'List consolidation groups in organisation' })
  listGroups(@Param('organisationId') organisationId: string) {
    return this.consolidationService.listGroups(organisationId);
  }

  @Post('groups')
  @RequirePermissions('voucher:create')
  @ApiOperation({ summary: 'Create a multi-entity consolidation group' })
  createGroup(
    @Param('organisationId') organisationId: string,
    @CurrentUser() user: AuthenticatedUserContext,
    @Body(new ZodValidationPipe(createConsolidationGroupSchema))
    body: CreateConsolidationGroupInput,
  ) {
    return this.consolidationService.createGroup(organisationId, user.id, body);
  }

  @Post('groups/:groupId/members')
  @RequirePermissions('voucher:create')
  @ApiOperation({ summary: 'Add or update a subsidiary entity in consolidation group' })
  addMember(
    @Param('organisationId') organisationId: string,
    @Param('groupId') groupId: string,
    @Body(new ZodValidationPipe(addConsolidationMemberSchema))
    body: AddConsolidationMemberInput,
  ) {
    return this.consolidationService.addMember(organisationId, groupId, body);
  }

  @Get('groups/:groupId/intercompany')
  @RequirePermissions('audit:read')
  @ApiOperation({ summary: 'List intercompany transactions and eliminations' })
  listIntercompany(
    @Param('organisationId') organisationId: string,
    @Param('groupId') groupId: string,
  ) {
    return this.consolidationService.listIntercompany(organisationId, groupId);
  }

  @Post('groups/:groupId/intercompany')
  @RequirePermissions('voucher:create')
  @ApiOperation({ summary: 'Record an intercompany transaction / elimination' })
  createIntercompany(
    @Param('organisationId') organisationId: string,
    @Param('groupId') groupId: string,
    @CurrentUser() user: AuthenticatedUserContext,
    @Body(new ZodValidationPipe(createIntercompanySchema))
    body: CreateIntercompanyInput,
  ) {
    return this.consolidationService.createIntercompany(
      organisationId,
      groupId,
      user.id,
      body,
    );
  }

  @Get('groups/:groupId/report')
  @RequirePermissions('audit:read')
  @ApiOperation({
    summary:
      'Generate live multi-entity consolidated group report with FX translation and eliminations',
  })
  getReport(
    @Param('organisationId') organisationId: string,
    @Param('groupId') groupId: string,
  ) {
    return this.consolidationService.getConsolidatedReport(
      organisationId,
      groupId,
    );
  }
}
