import {
  Body,
  Controller,
  Get,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  submitExamAttemptSchema,
  upsertLearningProgressSchema,
  type SubmitExamAttemptInput,
  type UpsertLearningProgressInput,
} from '@ledgerx/validation';
import {
  CurrentUser,
  type AuthenticatedUserContext,
} from '../common/decorators/current-user.decorator';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';
import { LearningService } from './learning.service';

@ApiTags('learning')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('learning')
export class LearningController {
  constructor(private readonly learningService: LearningService) {}

  @Get('courses')
  @ApiOperation({ summary: 'List Commerce Learning Academy courses by track' })
  listCourses(@Query('track') track?: string) {
    return this.learningService.listCourses(track);
  }

  @Get('questions')
  @ApiOperation({ summary: 'List Academy MCQ, Numerical, and Case Study questions' })
  listQuestions(@Query('track') track?: string) {
    return this.learningService.listQuestions(track);
  }

  @Get('progress')
  @ApiOperation({ summary: 'Get user lesson completion and study notes' })
  listProgress(@CurrentUser() user: AuthenticatedUserContext) {
    return this.learningService.listProgress(user.id);
  }

  @Post('progress')
  @ApiOperation({ summary: 'Save lesson completion and personal revision notes' })
  upsertProgress(
    @CurrentUser() user: AuthenticatedUserContext,
    @Body(new ZodValidationPipe(upsertLearningProgressSchema))
    body: UpsertLearningProgressInput,
  ) {
    return this.learningService.upsertProgress(user.id, body);
  }

  @Get('attempts')
  @ApiOperation({ summary: 'List user mock test and practice exam attempts' })
  listAttempts(@CurrentUser() user: AuthenticatedUserContext) {
    return this.learningService.listAttempts(user.id);
  }

  @Post('attempts')
  @ApiOperation({ summary: 'Grade and record an Academy practice/mock test attempt' })
  submitAttempt(
    @CurrentUser() user: AuthenticatedUserContext,
    @Body(new ZodValidationPipe(submitExamAttemptSchema))
    body: SubmitExamAttemptInput,
  ) {
    return this.learningService.submitAttempt(user.id, body);
  }
}
