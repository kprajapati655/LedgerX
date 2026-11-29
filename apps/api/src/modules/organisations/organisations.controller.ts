import { Body, Controller, Get, Param, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { OrganisationSummary } from '@ledgerx/shared';
import {
  createOrganisationSchema,
  type CreateOrganisationInput,
} from '@ledgerx/validation';
import {
  CurrentUser,
  type AuthenticatedUserContext,
} from '../common/decorators/current-user.decorator';
import { RequirePermissions } from '../common/decorators/permissions.decorator';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { OrganisationRbacGuard } from '../common/guards/organisation-rbac.guard';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';
import { OrganisationsService } from './organisations.service';

@ApiTags('organisations')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('organisations')
export class OrganisationsController {
  constructor(private readonly organisationsService: OrganisationsService) {}

  @Get()
  @ApiOperation({ summary: 'List organisations the current user belongs to' })
  list(@CurrentUser() user: AuthenticatedUserContext): Promise<OrganisationSummary[]> {
    return this.organisationsService.listForUser(user.id);
  }

  @Post()
  @ApiOperation({ summary: 'Create a new organisation (assigns creator as OWNER)' })
  create(
    @CurrentUser() user: AuthenticatedUserContext,
    @Body(new ZodValidationPipe(createOrganisationSchema))
    body: CreateOrganisationInput,
  ): Promise<OrganisationSummary> {
    return this.organisationsService.create(user.id, body);
  }

  @Get(':organisationId')
  @UseGuards(OrganisationRbacGuard)
  @RequirePermissions('org:read')
  @ApiOperation({ summary: 'Get organisation details' })
  getOne(
    @Param('organisationId') organisationId: string,
    @CurrentUser() user: AuthenticatedUserContext,
  ): Promise<OrganisationSummary> {
    return this.organisationsService.getById(organisationId, user.id);
  }
}
