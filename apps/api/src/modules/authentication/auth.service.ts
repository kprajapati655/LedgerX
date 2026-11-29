import {
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import type {
  AuthSessionResponse,
  AuthUser,
  PermissionCode,
  RoleCode,
} from '@ledgerx/shared';
import type { LoginInput, RegisterInput } from '@ledgerx/validation';
import { randomUUID } from 'node:crypto';
import { PrismaService } from '../database/prisma.service';
import { hashSessionToken } from '../common/guards/jwt-auth.guard';
import { hashPassword, verifyPassword } from './password.util';

const SESSION_DURATION_MS = 12 * 60 * 60 * 1000;

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
  ) {}

  async register(
    input: RegisterInput,
    meta?: { userAgent?: string; ipAddress?: string },
  ): Promise<AuthSessionResponse> {
    const existing = await this.prisma.user.findUnique({
      where: { email: input.email },
    });
    if (existing) {
      throw new ConflictException('An account with this email already exists');
    }

    const passwordHash = await hashPassword(input.password);
    const user = await this.prisma.user.create({
      data: {
        email: input.email,
        passwordHash,
        fullName: input.fullName,
      },
    });

    await this.prisma.auditLog.create({
      data: {
        userId: user.id,
        action: 'AUTH_REGISTER',
        resourceType: 'User',
        resourceId: user.id,
      },
    });

    return this.issueSession(user.id, meta);
  }

  async login(
    input: LoginInput,
    meta?: { userAgent?: string; ipAddress?: string },
  ): Promise<AuthSessionResponse> {
    const user = await this.prisma.user.findUnique({
      where: { email: input.email },
    });
    if (!user || !user.isActive) {
      throw new UnauthorizedException('Invalid email or password');
    }

    const valid = await verifyPassword(input.password, user.passwordHash);
    if (!valid) {
      throw new UnauthorizedException('Invalid email or password');
    }

    await this.prisma.auditLog.create({
      data: {
        userId: user.id,
        action: 'AUTH_LOGIN',
        resourceType: 'User',
        resourceId: user.id,
      },
    });

    return this.issueSession(user.id, meta);
  }

  async logout(sessionId: string, userId: string): Promise<{ success: true }> {
    await this.prisma.session.updateMany({
      where: { id: sessionId, userId, revokedAt: null },
      data: { revokedAt: new Date() },
    });

    await this.prisma.auditLog.create({
      data: {
        userId,
        action: 'AUTH_LOGOUT',
        resourceType: 'Session',
        resourceId: sessionId,
      },
    });

    return { success: true };
  }

  async getProfile(userId: string): Promise<AuthUser> {
    const user = await this.prisma.user.findUniqueOrThrow({
      where: { id: userId },
      include: {
        organisationRoles: {
          include: {
            organisation: true,
            role: {
              include: {
                permissions: {
                  include: { permission: true },
                },
              },
            },
          },
        },
      },
    });

    return {
      id: user.id,
      email: user.email,
      fullName: user.fullName,
      isActive: user.isActive,
      memberships: user.organisationRoles.map((m) => ({
        organisationId: m.organisationId,
        organisationName: m.organisation.name,
        organisationSlug: m.organisation.slug,
        roleCode: m.role.code as RoleCode,
        permissions: m.role.permissions.map(
          (rp) => rp.permission.code as PermissionCode,
        ),
      })),
    };
  }

  private async issueSession(
    userId: string,
    meta?: { userAgent?: string; ipAddress?: string },
  ): Promise<AuthSessionResponse> {
    const sessionId = randomUUID();
    const expiresAt = new Date(Date.now() + SESSION_DURATION_MS);
    const accessToken = await this.jwtService.signAsync({
      sub: userId,
      sid: sessionId,
    });

    await this.prisma.session.create({
      data: {
        id: sessionId,
        userId,
        tokenHash: hashSessionToken(accessToken),
        expiresAt,
        userAgent: meta?.userAgent,
        ipAddress: meta?.ipAddress,
      },
    });

    const user = await this.getProfile(userId);
    return {
      accessToken,
      expiresAt: expiresAt.toISOString(),
      user,
    };
  }
}
