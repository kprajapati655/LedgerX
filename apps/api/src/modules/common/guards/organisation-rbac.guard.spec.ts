import { ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { describe, expect, it } from 'vitest';
import type { AuthenticatedUserContext } from '../decorators/current-user.decorator';
import { OrganisationRbacGuard } from './organisation-rbac.guard';

function createContext(
  user: AuthenticatedUserContext | undefined,
  organisationId?: string,
  requiredPermissions: string[] = [],
) {
  const reflector = {
    getAllAndOverride: () => requiredPermissions,
  } as unknown as Reflector;

  const guard = new OrganisationRbacGuard(reflector);

  const executionContext = {
    getHandler: () => ({}),
    getClass: () => ({}),
    switchToHttp: () => ({
      getRequest: () => ({
        params: organisationId ? { organisationId } : {},
        headers: {},
        user,
      }),
    }),
  } as never;

  return { guard, executionContext };
}

const sampleUser: AuthenticatedUserContext = {
  id: 'user-1',
  email: 'accountant@ledgerx.test',
  fullName: 'Test Accountant',
  isActive: true,
  sessionId: 'sess-1',
  memberships: [
    {
      organisationId: 'org-1',
      organisationName: 'Acme Corp',
      organisationSlug: 'acme-corp',
      roleCode: 'ACCOUNTANT',
      permissions: ['org:read', 'entity:read', 'entity:manage'],
    },
  ],
};

describe('OrganisationRbacGuard', () => {
  it('allows access when user belongs to organisation and holds required permission', () => {
    const { guard, executionContext } = createContext(
      sampleUser,
      'org-1',
      ['entity:manage'],
    );
    expect(guard.canActivate(executionContext)).toBe(true);
  });

  it('denies access when user does not belong to the requested organisation', () => {
    const { guard, executionContext } = createContext(
      sampleUser,
      'org-other',
      ['org:read'],
    );
    expect(() => guard.canActivate(executionContext)).toThrow(ForbiddenException);
  });

  it('denies access when user lacks required permission', () => {
    const { guard, executionContext } = createContext(
      sampleUser,
      'org-1',
      ['period:lock'],
    );
    expect(() => guard.canActivate(executionContext)).toThrow(ForbiddenException);
  });
});
