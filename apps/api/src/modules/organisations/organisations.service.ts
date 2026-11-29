import {
  ConflictException,
  Injectable,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import type { OrganisationSummary, RoleCode } from '@ledgerx/shared';
import type { CreateOrganisationInput } from '@ledgerx/validation';
import { PrismaService } from '../database/prisma.service';

@Injectable()
export class OrganisationsService {
  constructor(private readonly prisma: PrismaService) {}

  async listForUser(userId: string): Promise<OrganisationSummary[]> {
    const memberships = await this.prisma.userOrganisationRole.findMany({
      where: { userId },
      include: {
        organisation: true,
        role: true,
      },
      orderBy: { createdAt: 'asc' },
    });

    return memberships.map((m) => ({
      id: m.organisation.id,
      name: m.organisation.name,
      slug: m.organisation.slug,
      roleCode: m.role.code as RoleCode,
      createdAt: m.organisation.createdAt.toISOString(),
    }));
  }

  async getById(organisationId: string, userId: string): Promise<OrganisationSummary> {
    const membership = await this.prisma.userOrganisationRole.findUnique({
      where: {
        userId_organisationId: { userId, organisationId },
      },
      include: {
        organisation: true,
        role: true,
      },
    });

    if (!membership) {
      throw new NotFoundException('Organisation not found');
    }

    return {
      id: membership.organisation.id,
      name: membership.organisation.name,
      slug: membership.organisation.slug,
      roleCode: membership.role.code as RoleCode,
      createdAt: membership.organisation.createdAt.toISOString(),
    };
  }

  async create(
    userId: string,
    input: CreateOrganisationInput,
  ): Promise<OrganisationSummary> {
    const existingSlug = await this.prisma.organisation.findUnique({
      where: { slug: input.slug },
    });
    if (existingSlug) {
      throw new ConflictException('Organisation slug is already in use');
    }

    const ownerRole = await this.prisma.role.findUnique({
      where: { code: 'OWNER' },
    });
    if (!ownerRole) {
      throw new InternalServerErrorException(
        'System OWNER role missing. Run database seed first.',
      );
    }

    const created = await this.prisma.$transaction(async (tx) => {
      const org = await tx.organisation.create({
        data: {
          name: input.name,
          slug: input.slug,
          createdById: userId,
        },
      });

      await tx.userOrganisationRole.create({
        data: {
          userId,
          organisationId: org.id,
          roleId: ownerRole.id,
        },
      });

      await tx.auditLog.create({
        data: {
          organisationId: org.id,
          userId,
          action: 'ORGANISATION_CREATED',
          resourceType: 'Organisation',
          resourceId: org.id,
          metadata: { name: org.name, slug: org.slug },
        },
      });

      return org;
    });

    return {
      id: created.id,
      name: created.name,
      slug: created.slug,
      roleCode: 'OWNER',
      createdAt: created.createdAt.toISOString(),
    };
  }
}
