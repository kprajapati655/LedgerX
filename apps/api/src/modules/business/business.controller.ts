import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  createBusinessOrderSchema,
  createBusinessPartySchema,
  createFixedAssetSchema,
  createInventoryItemSchema,
  createPayrollRunSchema,
  createResponsibilityCentreSchema,
  createTreasuryAccountSchema,
  createWarehouseSchema,
  settleBusinessOrderSchema,
  type CreateBusinessOrderInput,
  type CreateBusinessPartyInput,
  type CreateFixedAssetInput,
  type CreateInventoryItemInput,
  type CreatePayrollRunInput,
  type CreateResponsibilityCentreInput,
  type CreateTreasuryAccountInput,
  type CreateWarehouseInput,
  type SettleBusinessOrderInput,
} from '@ledgerx/validation';
import {
  CurrentUser,
  type AuthenticatedUserContext,
} from '../common/decorators/current-user.decorator';
import { RequirePermissions } from '../common/decorators/permissions.decorator';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { OrganisationRbacGuard } from '../common/guards/organisation-rbac.guard';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';
import { BusinessService } from './business.service';

@ApiTags('business')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, OrganisationRbacGuard)
@Controller('organisations/:organisationId/entities/:entityId/business')
export class BusinessController {
  constructor(private readonly businessService: BusinessService) {}

  @Get('parties')
  @RequirePermissions('audit:read')
  @ApiOperation({ summary: 'List customers and vendors' })
  listParties(
    @Param('organisationId') organisationId: string,
    @Param('entityId') entityId: string,
  ) {
    return this.businessService.listParties(organisationId, entityId);
  }

  @Post('parties')
  @RequirePermissions('voucher:create')
  @ApiOperation({ summary: 'Create customer or vendor' })
  createParty(
    @Param('organisationId') organisationId: string,
    @Param('entityId') entityId: string,
    @Body(new ZodValidationPipe(createBusinessPartySchema))
    body: CreateBusinessPartyInput,
  ) {
    return this.businessService.createParty(organisationId, entityId, body);
  }

  @Get('aging')
  @RequirePermissions('audit:read')
  @ApiOperation({ summary: 'Get Receivables and Payables aging buckets' })
  getAging(
    @Param('organisationId') organisationId: string,
    @Param('entityId') entityId: string,
  ) {
    return this.businessService.getAgingSummary(organisationId, entityId);
  }

  @Get('warehouses')
  @RequirePermissions('audit:read')
  listWarehouses(
    @Param('organisationId') organisationId: string,
    @Param('entityId') entityId: string,
  ) {
    return this.businessService.listWarehouses(organisationId, entityId);
  }

  @Post('warehouses')
  @RequirePermissions('voucher:create')
  createWarehouse(
    @Param('organisationId') organisationId: string,
    @Param('entityId') entityId: string,
    @Body(new ZodValidationPipe(createWarehouseSchema))
    body: CreateWarehouseInput,
  ) {
    return this.businessService.createWarehouse(organisationId, entityId, body);
  }

  @Get('inventory')
  @RequirePermissions('audit:read')
  listInventory(
    @Param('organisationId') organisationId: string,
    @Param('entityId') entityId: string,
  ) {
    return this.businessService.listInventory(organisationId, entityId);
  }

  @Post('inventory')
  @RequirePermissions('voucher:create')
  createInventory(
    @Param('organisationId') organisationId: string,
    @Param('entityId') entityId: string,
    @Body(new ZodValidationPipe(createInventoryItemSchema))
    body: CreateInventoryItemInput,
  ) {
    return this.businessService.createInventoryItem(
      organisationId,
      entityId,
      body,
    );
  }

  @Get('orders')
  @RequirePermissions('audit:read')
  listOrders(
    @Param('organisationId') organisationId: string,
    @Param('entityId') entityId: string,
  ) {
    return this.businessService.listOrders(organisationId, entityId);
  }

  @Post('orders')
  @RequirePermissions('voucher:create')
  createOrder(
    @Param('organisationId') organisationId: string,
    @Param('entityId') entityId: string,
    @CurrentUser() user: AuthenticatedUserContext,
    @Body(new ZodValidationPipe(createBusinessOrderSchema))
    body: CreateBusinessOrderInput,
  ) {
    return this.businessService.createOrder(
      organisationId,
      entityId,
      user.id,
      body,
    );
  }

  @Post('orders/:orderId/settle')
  @RequirePermissions('voucher:create')
  settleOrder(
    @Param('organisationId') organisationId: string,
    @Param('entityId') entityId: string,
    @Param('orderId') orderId: string,
    @CurrentUser() user: AuthenticatedUserContext,
    @Body(new ZodValidationPipe(settleBusinessOrderSchema))
    body: SettleBusinessOrderInput,
  ) {
    return this.businessService.settleOrder(
      organisationId,
      entityId,
      orderId,
      user.id,
      body,
    );
  }

  @Get('treasury')
  @RequirePermissions('audit:read')
  listTreasury(
    @Param('organisationId') organisationId: string,
    @Param('entityId') entityId: string,
  ) {
    return this.businessService.listTreasuryAccounts(organisationId, entityId);
  }

  @Post('treasury')
  @RequirePermissions('voucher:create')
  createTreasury(
    @Param('organisationId') organisationId: string,
    @Param('entityId') entityId: string,
    @Body(new ZodValidationPipe(createTreasuryAccountSchema))
    body: CreateTreasuryAccountInput,
  ) {
    return this.businessService.createTreasuryAccount(
      organisationId,
      entityId,
      body,
    );
  }

  @Get('fixed-assets')
  @RequirePermissions('audit:read')
  listFixedAssets(
    @Param('organisationId') organisationId: string,
    @Param('entityId') entityId: string,
  ) {
    return this.businessService.listFixedAssets(organisationId, entityId);
  }

  @Post('fixed-assets')
  @RequirePermissions('voucher:create')
  createFixedAsset(
    @Param('organisationId') organisationId: string,
    @Param('entityId') entityId: string,
    @CurrentUser() user: AuthenticatedUserContext,
    @Body(new ZodValidationPipe(createFixedAssetSchema))
    body: CreateFixedAssetInput,
  ) {
    return this.businessService.createFixedAsset(
      organisationId,
      entityId,
      user.id,
      body,
    );
  }

  @Get('payroll')
  @RequirePermissions('audit:read')
  listPayroll(
    @Param('organisationId') organisationId: string,
    @Param('entityId') entityId: string,
  ) {
    return this.businessService.listPayrollRuns(organisationId, entityId);
  }

  @Post('payroll')
  @RequirePermissions('voucher:create')
  createPayroll(
    @Param('organisationId') organisationId: string,
    @Param('entityId') entityId: string,
    @CurrentUser() user: AuthenticatedUserContext,
    @Body(new ZodValidationPipe(createPayrollRunSchema))
    body: CreatePayrollRunInput,
  ) {
    return this.businessService.createPayrollRun(
      organisationId,
      entityId,
      user.id,
      body,
    );
  }

  @Get('centres')
  @RequirePermissions('audit:read')
  listCentres(
    @Param('organisationId') organisationId: string,
    @Param('entityId') entityId: string,
  ) {
    return this.businessService.listCentres(organisationId, entityId);
  }

  @Post('centres')
  @RequirePermissions('voucher:create')
  createCentre(
    @Param('organisationId') organisationId: string,
    @Param('entityId') entityId: string,
    @Body(new ZodValidationPipe(createResponsibilityCentreSchema))
    body: CreateResponsibilityCentreInput,
  ) {
    return this.businessService.createCentre(organisationId, entityId, body);
  }
}
