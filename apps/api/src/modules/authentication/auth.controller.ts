import { Body, Controller, Get, Post, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { AuthSessionResponse, AuthUser } from '@ledgerx/shared';
import {
  loginSchema,
  registerSchema,
  type LoginInput,
  type RegisterInput,
} from '@ledgerx/validation';
import {
  CurrentUser,
  type AuthenticatedUserContext,
} from '../common/decorators/current-user.decorator';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';
import { AuthService } from './auth.service';

@ApiTags('authentication')
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('register')
  @ApiOperation({ summary: 'Register a new LedgerX user account' })
  register(
    @Body(new ZodValidationPipe(registerSchema)) body: RegisterInput,
    @Req() req: { headers: Record<string, string | string[] | undefined>; ip?: string },
  ): Promise<AuthSessionResponse> {
    const ua = req.headers['user-agent'];
    return this.authService.register(body, {
      userAgent: Array.isArray(ua) ? ua[0] : ua,
      ipAddress: req.ip,
    });
  }

  @Post('login')
  @ApiOperation({ summary: 'Authenticate and create a session' })
  login(
    @Body(new ZodValidationPipe(loginSchema)) body: LoginInput,
    @Req() req: { headers: Record<string, string | string[] | undefined>; ip?: string },
  ): Promise<AuthSessionResponse> {
    const ua = req.headers['user-agent'];
    return this.authService.login(body, {
      userAgent: Array.isArray(ua) ? ua[0] : ua,
      ipAddress: req.ip,
    });
  }

  @Post('logout')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Revoke current session' })
  logout(@CurrentUser() user: AuthenticatedUserContext): Promise<{ success: true }> {
    return this.authService.logout(user.sessionId, user.id);
  }

  @Get('me')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get authenticated user profile and organisation memberships' })
  me(@CurrentUser() user: AuthenticatedUserContext): AuthUser {
    return {
      id: user.id,
      email: user.email,
      fullName: user.fullName,
      isActive: user.isActive,
      memberships: user.memberships,
    };
  }
}
