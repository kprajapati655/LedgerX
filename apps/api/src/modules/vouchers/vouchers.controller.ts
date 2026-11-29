import { Body, Controller, Get, Param, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { VoucherSummary } from '@ledgerx/shared';
import {
  createVoucherSchema,
  reverseVoucherSchema,
  type CreateVoucherInput,
  type ReverseVoucherInput,
} from '@ledgerx/validation';
import {
  CurrentUser,
  type AuthenticatedUserContext,
} from '../common/decorators/current-user.decorator';
import { RequirePermissions } from '../common/decorators/permissions.decorator';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { OrganisationRbacGuard } from '../common/guards/organisation-rbac.guard';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';
import { VouchersService } from './vouchers.service';

@ApiTags('vouchers')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, OrganisationRbacGuard)
@Controller('organisations/:organisationId/entities/:entityId/vouchers')
export class VouchersController {
  constructor(private readonly vouchersService: VouchersService) {}

  @Get()
  @RequirePermissions('voucher:read')
  @ApiOperation({ summary: 'List vouchers for an entity' })
  list(
    @Param('organisationId') organisationId: string,
    @Param('entityId') entityId: string,
  ): Promise<VoucherSummary[]> {
    return this.vouchersService.listVouchers(organisationId, entityId);
  }

  @Post()
  @RequirePermissions('voucher:create')
  @ApiOperation({ summary: 'Create a balanced draft voucher' })
  create(
    @Param('organisationId') organisationId: string,
    @Param('entityId') entityId: string,
    @CurrentUser() user: AuthenticatedUserContext,
    @Body(new ZodValidationPipe(createVoucherSchema)) body: CreateVoucherInput,
  ): Promise<VoucherSummary> {
    return this.vouchersService.createDraftVoucher(
      organisationId,
      entityId,
      user.id,
      body,
    );
  }

  @Post(':voucherId/post')
  @RequirePermissions('voucher:post')
  @ApiOperation({ summary: 'Post a draft voucher to the General Ledger' })
  post(
    @Param('organisationId') organisationId: string,
    @Param('entityId') entityId: string,
    @Param('voucherId') voucherId: string,
    @CurrentUser() user: AuthenticatedUserContext,
  ): Promise<VoucherSummary> {
    return this.vouchersService.postVoucher(
      organisationId,
      entityId,
      voucherId,
      user.id,
    );
  }

  @Post(':voucherId/reverse')
  @RequirePermissions('voucher:reverse')
  @ApiOperation({ summary: 'Create and post a controlled reversal for a posted voucher' })
  reverse(
    @Param('organisationId') organisationId: string,
    @Param('entityId') entityId: string,
    @Param('voucherId') voucherId: string,
    @CurrentUser() user: AuthenticatedUserContext,
    @Body(new ZodValidationPipe(reverseVoucherSchema)) body: ReverseVoucherInput,
  ): Promise<VoucherSummary> {
    return this.vouchersService.reverseVoucher(
      organisationId,
      entityId,
      voucherId,
      user.id,
      body,
    );
  }
}
