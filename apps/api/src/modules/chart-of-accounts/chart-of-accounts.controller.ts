import { Body, Controller, Get, Param, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { AccountSummary } from '@ledgerx/shared';
import { createAccountSchema, type CreateAccountInput } from '@ledgerx/validation';
import {
  CurrentUser,
  type AuthenticatedUserContext,
} from '../common/decorators/current-user.decorator';
import { RequirePermissions } from '../common/decorators/permissions.decorator';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { OrganisationRbacGuard } from '../common/guards/organisation-rbac.guard';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';
import { ChartOfAccountsService } from './chart-of-accounts.service';

@ApiTags('chart-of-accounts')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, OrganisationRbacGuard)
@Controller('organisations/:organisationId/entities/:entityId/accounts')
export class ChartOfAccountsController {
  constructor(private readonly coaService: ChartOfAccountsService) {}

  @Get()
  @RequirePermissions('account:read')
  @ApiOperation({ summary: 'List Chart of Accounts for an entity' })
  list(
    @Param('organisationId') organisationId: string,
    @Param('entityId') entityId: string,
  ): Promise<AccountSummary[]> {
    return this.coaService.listAccounts(organisationId, entityId);
  }

  @Post()
  @RequirePermissions('account:manage')
  @ApiOperation({ summary: 'Create an account in the entity Chart of Accounts' })
  create(
    @Param('organisationId') organisationId: string,
    @Param('entityId') entityId: string,
    @CurrentUser() user: AuthenticatedUserContext,
    @Body(new ZodValidationPipe(createAccountSchema)) body: CreateAccountInput,
  ): Promise<AccountSummary> {
    return this.coaService.createAccount(organisationId, entityId, user.id, body);
  }

  @Post('seed-default')
  @RequirePermissions('account:manage')
  @ApiOperation({ summary: 'Seed starter Chart of Accounts for an empty entity' })
  seedDefault(
    @Param('organisationId') organisationId: string,
    @Param('entityId') entityId: string,
    @CurrentUser() user: AuthenticatedUserContext,
  ): Promise<AccountSummary[]> {
    return this.coaService.seedStarterAccounts(organisationId, entityId, user.id);
  }
}
