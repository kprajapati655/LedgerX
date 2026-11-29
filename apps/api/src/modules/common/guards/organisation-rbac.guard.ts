import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { PermissionCode } from '@ledgerx/shared';
import type { AuthenticatedUserContext } from '../decorators/current-user.decorator';
import { REQUIRED_PERMISSIONS_KEY } from '../decorators/permissions.decorator';

@Injectable()
export class OrganisationRbacGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<{
      params?: Record<string, string>;
      headers: Record<string, string | string[] | undefined>;
      user?: AuthenticatedUserContext;
    }>();

    const user = request.user;
    if (!user) {
      throw new ForbiddenException('Authenticated user context missing');
    }

    const headerOrg = request.headers['x-organisation-id'];
    const headerOrgId = Array.isArray(headerOrg) ? headerOrg[0] : headerOrg;
    const organisationId = request.params?.organisationId ?? headerOrgId;

    if (!organisationId) {
      throw new ForbiddenException('Organisation context is required');
    }

    const membership = user.memberships.find(
      (item) => item.organisationId === organisationId,
    );
    if (!membership) {
      throw new ForbiddenException('Access denied for this organisation');
    }

    const requiredPermissions =
      this.reflector.getAllAndOverride<PermissionCode[]>(
        REQUIRED_PERMISSIONS_KEY,
        [context.getHandler(), context.getClass()],
      ) ?? [];

    const missing = requiredPermissions.filter(
      (permission) => !membership.permissions.includes(permission),
    );
    if (missing.length > 0) {
      throw new ForbiddenException(
        `Missing required permissions: ${missing.join(', ')}`,
      );
    }

    return true;
  }
}
