import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../common/prisma/prisma.service';
import { Prisma } from '@prisma/client';
import { CreateCompanyDto, UpdateCompanyDto, QueryCompaniesDto } from './dto';
import { AttachmentMatchConfig, matchFileToCompany, scanAndMatchFiles } from '../attachments/attachment-matching.service';

@Injectable()
export class CompaniesService {
  constructor(
    private prisma: PrismaService,
    private attachmentMatching: AttachmentMatchConfig,
  ) {}

  // ============================================================================
  // Company CRUD Operations
  // ============================================================================

  async findAll(query: QueryCompaniesDto) {
    const {
      page = 1,
      limit = 30,
      search,
      categoryId,
      statusId,
      importance,
      type,
      archived = false,
      sortBy = 'updatedAt',
      sortOrder = 'desc',
      dateFrom,
      dateTo,
      healthMin,
      healthMax,
    } = query;

    const where: Prisma.CompanyWhereInput = {
      archived,
      ...(categoryId && { categoryId }),
      ...(statusId && { statusId }),
      ...(importance && { importance }),
      ...(type && { type }),
      ...(search && {
        OR: [
          { name: { contains: search } },
          { city: { contains: search } },
          { country: { contains: search } },
          { email: { contains: search } },
          { description: { contains: search } },
          { ipAddress: { contains: search } },
          { serialNumber: { contains: search } },
          { registerCode: { contains: search } },
          { customFields: { contains: search } },
        ],
      }),
      ...(healthMin !== undefined && { healthScore: { gte: healthMin } }),
      ...(healthMax !== undefined && { healthScore: { lte: healthMax } }),
      ...(dateFrom && { createdAt: { gte: new Date(dateFrom) } }),
      ...(dateTo && { createdAt: { lte: new Date(dateTo) } }),
    };

    const orderBy: Prisma.CompanyOrderByWithRelationInput = {
      [sortBy]: sortOrder === 'asc' ? 'asc' : 'desc',
    };

    const [companies, total] = await this.prisma.company.findManyAndCount({
      where,
      orderBy,
      skip: (page - 1) * limit,
      take: limit,
      include: {
        category: true,
        status: true,
        logo: true,
        photos: {
          where: { isPrimary: false },
          orderBy: { createdAt: 'desc' },
          take: 10,
        },
        documents: {
          take: 10,
        },
      },
    });

    return {
      data: companies,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async findOne(id: string) {
    const company = await this.prisma.company.findUnique({
      where: { id },
      include: {
        category: true,
        status: true,
        logo: true,
        photos: {
          orderBy: { createdAt: 'desc' },
        },
        documents: {
          orderBy: { createdAt: 'desc' },
        },
        importHistory: {
          orderBy: { createdAt: 'desc' },
          take: 10,
        },
      },
    });

    if (!company) {
      throw new NotFoundException(`Company with ID ${id} not found`);
    }

    return company;
  }

  async create(createDto: CreateCompanyDto) {
    // Check for duplicate by name + city
    const existing = await this.prisma.company.findFirst({
      where: {
        name: createDto.name,
        city: createDto.city,
        archived: false,
      },
    });

    if (existing) {
      throw new BadRequestException(
        `Company "${createDto.name}" in ${createDto.city} already exists`,
      );
    }

    const company = await this.prisma.company.create({
      data: {
        ...createDto,
        customFields: createDto.customFields || {},
        tags: createDto.tags || [],
      },
      include: {
        category: true,
        status: true,
      },
    });

    return company;
  }

  async update(id: string, updateDto: UpdateCompanyDto) {
    const existing = await this.findOne(id);

    // Check for duplicate by name + city (if changing name or city)
    if (updateDto.name !== existing.name || updateDto.city !== existing.city) {
      const duplicate = await this.prisma.company.findFirst({
        where: {
          name: updateDto.name,
          city: updateDto.city,
          id: { not: id },
          archived: false,
        },
      });

      if (duplicate) {
        throw new BadRequestException(
          `Company "${updateDto.name}" in ${updateDto.city} already exists`,
        );
      }
    }

    const company = await this.prisma.company.update({
      where: { id },
      data: {
        ...updateDto,
        customFields: updateDto.customFields !== undefined ? updateDto.customFields : existing.customFields,
        tags: updateDto.tags !== undefined ? updateDto.tags : existing.tags,
      },
      include: {
        category: true,
        status: true,
      },
    });

    return company;
  }

  async archive(id: string) {
    const company = await this.findOne(id);
    return this.prisma.company.update({
      where: { id },
      data: { archived: true },
      include: { category: true, status: true },
    });
  }

  async restore(id: string) {
    const company = await this.prisma.company.findUnique({
      where: { id, archived: true },
    });

    if (!company) {
      throw new NotFoundException(`Archived company with ID ${id} not found`);
    }

    return this.prisma.company.update({
      where: { id },
      data: { archived: false },
      include: { category: true, status: true },
    });
  }

  async delete(id: string) {
    const company = await this.findOne(id);
    await this.prisma.company.delete({
      where: { id },
    });
    return { success: true, message: `Company ${company.name} deleted` };
  }

  // ============================================================================
  // Attachment Matching During Import
  // ============================================================================

  async matchAttachmentsToCompanies(
    filePaths: string[],
    matchConfig: AttachmentMatchConfig,
  ) {
    const companies = await this.prisma.company.findMany({
      where: { archived: false },
      select: {
        id: true,
        name: true,
        city: true,
        ipAddress: true,
        port: true,
        username: true,
        password: true,
        serialNumber: true,
        registerCode: true,
        email: true,
      },
    });

    const matched = new Map<string, string[]>();

    for (const filePath of filePaths) {
      const companyId = matchFileToCompany(filePath, companies, matchConfig);
      if (companyId) {
        const existing = matched.get(companyId) || [];
        matched.set(companyId, [...existing, filePath]);
      }
    }

    return matched;
  }

  // ============================================================================
  // Statistics
  // ============================================================================

  async getStatistics() {
    const [total, active, archived, byCategory, byStatus, recent] = await Promise.all([
      this.prisma.company.count(),
      this.prisma.company.count({ where: { archived: false } }),
      this.prisma.company.count({ where: { archived: true } }),
      this.prisma.company.groupBy({
        by: ['categoryId'],
        where: { archived: false },
        _count: { id: true },
      }),
      this.prisma.company.groupBy({
        by: ['statusId'],
        where: { archived: false },
        _count: { id: true },
      }),
      this.prisma.company.findMany({
        where: { archived: false },
        orderBy: { updatedAt: 'desc' },
        take: 10,
        select: { id: true, name: true, city: true, country: true, updatedAt: true },
      }),
    ]);

    return {
      total,
      active,
      archived,
      byCategory: byCategory.map((c) => ({
        categoryId: c.categoryId,
        count: c._count.id,
      })),
      byStatus: byStatus.map((s) => ({
        statusId: s.statusId,
        count: s._count.id,
      })),
      recent,
    };
  }
}
