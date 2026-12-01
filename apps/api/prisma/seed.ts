import 'dotenv/config';
import { PrismaClient } from '@prisma/client';
import { STARTER_STANDARDS_CATALOG } from '@ledgerx/standards-core';

const prisma = new PrismaClient();

const PERMISSIONS = [
  { code: 'org:read', description: 'View organisation details and members' },
  { code: 'org:manage', description: 'Manage organisation settings and members' },
  { code: 'entity:read', description: 'View entities, branches, and fiscal years' },
  { code: 'entity:manage', description: 'Create and update entities, branches, and fiscal years' },
  { code: 'period:lock', description: 'Lock or unlock accounting periods' },
  { code: 'audit:read', description: 'Read organisation audit logs' },
  { code: 'account:read', description: 'View Chart of Accounts' },
  { code: 'account:manage', description: 'Create and manage Chart of Accounts' },
  { code: 'voucher:read', description: 'View vouchers and journal entries' },
  { code: 'voucher:create', description: 'Create draft vouchers' },
  { code: 'voucher:post', description: 'Post balanced vouchers to the General Ledger' },
  { code: 'voucher:reverse', description: 'Reverse posted vouchers' },
  { code: 'ledger:read', description: 'View General Ledger and Trial Balance' },
  { code: 'adjustment:read', description: 'View accounting adjustment schedules and runs' },
  { code: 'adjustment:manage', description: 'Create accounting adjustment schedules' },
  { code: 'adjustment:post', description: 'Execute period adjustment runs and post adjustment vouchers' },
  { code: 'reporting:read', description: 'View Financial Statement Studio and Notes to Accounts' },
  { code: 'reporting:manage', description: 'Configure statement account mappings and disclosure notes' },
  { code: 'standards:read', description: 'Search and view accounting standards and entity policies' },
  { code: 'standards:manage', description: 'Register standards, verify sources, and manage accounting policies' },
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
    description: 'Manage entities, fiscal calendars, period locks, and accounting setup.',
    permissions: PERMISSIONS.map((p) => p.code),
  },
  {
    code: 'ACCOUNTANT',
    name: 'Accountant',
    description: 'Manage Chart of Accounts, create/post/reverse vouchers, and view ledgers.',
    permissions: [
      'org:read',
      'entity:read',
      'entity:manage',
      'account:read',
      'account:manage',
      'voucher:read',
      'voucher:create',
      'voucher:post',
      'voucher:reverse',
      'ledger:read',
      'adjustment:read',
      'adjustment:manage',
      'adjustment:post',
      'reporting:read',
      'reporting:manage',
      'standards:read',
      'standards:manage',
    ],
  },
  {
    code: 'AUDITOR',
    name: 'Auditor',
    description: 'Read-only access to entities, periods, vouchers, ledgers, and audit trail.',
    permissions: [
      'org:read',
      'entity:read',
      'audit:read',
      'account:read',
      'voucher:read',
      'ledger:read',
      'adjustment:read',
      'reporting:read',
      'standards:read',
    ],
  },
  {
    code: 'VIEWER',
    name: 'Viewer',
    description: 'Read-only access to organisation, entities, accounts, and reports.',
    permissions: [
      'org:read',
      'entity:read',
      'account:read',
      'voucher:read',
      'ledger:read',
      'adjustment:read',
      'reporting:read',
      'standards:read',
    ],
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

  for (const item of STARTER_STANDARDS_CATALOG) {
    const existing = await prisma.standard.findUnique({
      where: { identifier: item.identifier },
    });
    if (existing) continue;

    const source = await prisma.officialSource.create({
      data: {
        publisher: item.officialSource.publisher,
        documentTitle: item.officialSource.documentTitle,
        url: item.officialSource.url,
      },
    });

    await prisma.standard.create({
      data: {
        identifier: item.identifier,
        officialTitle: item.officialTitle,
        framework: item.framework,
        body: item.body,
        topic: item.topic,
        currentVersion: item.currentVersion,
        effectiveDate: new Date(`${item.effectiveDate}T00:00:00.000Z`),
        paragraphReference: item.paragraphReference,
        officialSourceId: source.id,
        sourceVerificationStatus: item.sourceVerificationStatus,
        treatmentExplanation: item.treatmentExplanation,
        versions: {
          create: item.versions.map((v) => ({
            version: v.version,
            effectiveDate: new Date(`${v.effectiveDate}T00:00:00.000Z`),
            paragraphReference: v.paragraphReference,
            amendmentSummary: v.amendmentSummary,
            recognitionGuidance: v.recognitionGuidance,
            measurementGuidance: v.measurementGuidance,
            presentationGuidance: v.presentationGuidance,
            disclosureRequirements: v.disclosureRequirements,
          })),
        },
      },
    });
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
