import 'dotenv/config';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

const PERMISSIONS = [
  { code: 'org:read', description: 'View organisation details and members' },
  { code: 'org:manage', description: 'Manage organisation settings and members' },
  { code: 'entity:read', description: 'View entities, branches, and fiscal years' },
  { code: 'entity:manage', description: 'Create and update entities, branches, and fiscal years' },
  { code: 'period:lock', description: 'Lock or unlock accounting periods' },
  { code: 'audit:read', description: 'Read organisation audit logs' },
] as const;

const ROLE_DEFINITIONS = [
  {
    code: 'OWNER',
    name: 'Owner',
    description: 'Full administrative control over the organisation and all entities.',
    permissions: PERMISSIONS.map((p) => p.code),
  },
  {
    code: 'ADMIN',
    name: 'Administrator',
    description: 'Manage entities, fiscal calendars, and period locks.',
    permissions: PERMISSIONS.map((p) => p.code),
  },
  {
    code: 'ACCOUNTANT',
    name: 'Accountant',
    description: 'View organisation/entities and manage day-to-day accounting operations.',
    permissions: ['org:read', 'entity:read', 'entity:manage'],
  },
  {
    code: 'AUDITOR',
    name: 'Auditor',
    description: 'Read-only access to entities, periods, and audit trail.',
    permissions: ['org:read', 'entity:read', 'audit:read'],
  },
  {
    code: 'VIEWER',
    name: 'Viewer',
    description: 'Read-only access to organisation and entity metadata.',
    permissions: ['org:read', 'entity:read'],
  },
] as const;

async function main(): Promise<void> {
  const permissionMap = new Map<string, string>();

  for (const perm of PERMISSIONS) {
    const record = await prisma.permission.upsert({
      where: { code: perm.code },
      update: { description: perm.description },
      create: { code: perm.code, description: perm.description },
    });
    permissionMap.set(record.code, record.id);
  }

  for (const roleDef of ROLE_DEFINITIONS) {
    const role = await prisma.role.upsert({
      where: { code: roleDef.code },
      update: { name: roleDef.name, description: roleDef.description },
      create: {
        code: roleDef.code,
        name: roleDef.name,
        description: roleDef.description,
      },
    });

    for (const permCode of roleDef.permissions) {
      const permissionId = permissionMap.get(permCode);
      if (!permissionId) continue;

      await prisma.rolePermission.upsert({
        where: {
          roleId_permissionId: {
            roleId: role.id,
            permissionId,
          },
        },
        update: {},
        create: {
          roleId: role.id,
          permissionId,
        },
      });
    }
  }
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (error) => {
    console.error('Seed failed:', error);
    await prisma.$disconnect();
    process.exit(1);
  });
