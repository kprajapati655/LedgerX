import { SetMetadata } from '@nestjs/common';
import type { PermissionCode } from '@ledgerx/shared';

export const REQUIRED_PERMISSIONS_KEY = 'ledgerx:required_permissions';

export const RequirePermissions = (...permissions: PermissionCode[]) =>
  SetMetadata(REQUIRED_PERMISSIONS_KEY, permissions);
