import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import type {
  AccountingFramework,
  FrameworkComparisonRow,
  SourceVerificationStatus,
  StandardBody,
  StandardRecord,
} from '@ledgerx/standards-core';
import {
  createStandardSchema,
  verifyStandardSchema,
  type CreateStandardInput,
  type VerifyStandardInput,
} from '@ledgerx/validation';
import {
  CurrentUser,
  type AuthenticatedUserContext,
} from '../common/decorators/current-user.decorator';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';
import { StandardsService } from './standards.service';

@ApiTags('standards')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('standards')
export class StandardsController {
  constructor(private readonly standardsService: StandardsService) {}

  @Get()
  @ApiOperation({ summary: 'Search accounting standards catalogue' })
  @ApiQuery({ name: 'query', required: false })
  @ApiQuery({ name: 'framework', required: false })
  @ApiQuery({ name: 'body', required: false })
  @ApiQuery({ name: 'verificationStatus', required: false })
  list(
    @Query('query') query?: string,
    @Query('framework') framework?: AccountingFramework,
    @Query('body') body?: StandardBody,
    @Query('verificationStatus') verificationStatus?: SourceVerificationStatus,
  ): Promise<StandardRecord[]> {
    return this.standardsService.listStandards({
      query,
      framework,
      body,
      verificationStatus,
    });
  }

  @Get('compare')
  @ApiOperation({ summary: 'Compare IFRS, Ind AS, and US GAAP standards by topic' })
  @ApiQuery({ name: 'topic', required: false })
  compare(@Query('topic') topic?: string): Promise<FrameworkComparisonRow[]> {
    return this.standardsService.compareByTopic(topic);
  }

  @Post()
  @ApiOperation({ summary: 'Register a standard with official source metadata' })
  create(
    @CurrentUser() user: AuthenticatedUserContext,
    @Body(new ZodValidationPipe(createStandardSchema)) body: CreateStandardInput,
  ): Promise<StandardRecord> {
    return this.standardsService.createStandard(user.id, body);
  }

  @Patch(':standardId/verify')
  @ApiOperation({ summary: 'Update source verification status for a standard' })
  verify(
    @Param('standardId') standardId: string,
    @CurrentUser() user: AuthenticatedUserContext,
    @Body(new ZodValidationPipe(verifyStandardSchema)) body: VerifyStandardInput,
  ): Promise<StandardRecord> {
    return this.standardsService.updateVerificationStatus(
      standardId,
      user.id,
      body,
    );
  }
}
