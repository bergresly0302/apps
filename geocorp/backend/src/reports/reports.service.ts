import { Injectable } from '@nestjs/common';
import { PrismaService } from '../common/prisma/prisma.service';

@Injectable()
export class ReportsService {
  constructor(private prisma: PrismaService) {}

  /**
   * Generate a company summary report
   */
  async generateCompanySummaryReport() {
    const [total, active, archived, byCategory, byStatus, byImportance, byType, recent] =
      await Promise.all([
        this.prisma.company.count(),
        this.prisma.company.count({ where: { archived: false } }),
        this.prisma.company.count({ where: { archived: true } }),
        this.prisma.company.groupBy({
          by: ['categoryId'],
          where: { archived: false },
          _count: { id: true },
          _avg: { employees: true, revenue: true, healthScore: true },
        }),
        this.prisma.company.groupBy({
          by: ['statusId'],
          where: { archived: false },
          _count: { id: true },
        }),
        this.prisma.company.groupBy({
          by: ['importance'],
          where: { archived: false },
          _count: { id: true },
        }),
        this.prisma.company.groupBy({
          by: ['type'],
          where: { archived: false },
          _count: { id: true },
        }),
        this.prisma.company.findMany({
          where: { archived: false },
          orderBy: { updatedAt: 'desc' },
          take: 20,
          select: {
            id: true,
            name: true,
            city: true,
            country: true,
            categoryId: true,
            statusId: true,
            importance: true,
            employees: true,
            revenue: true,
            healthScore: true,
            updatedAt: true,
          },
        }),
      ]);

    return {
      generatedAt: new Date().toISOString(),
      summary: {
        totalCompanies: total,
        activeCompanies: active,
        archivedCompanies: archived,
      },
      distribution: {
        byCategory: byCategory.map((c) => ({
          categoryId: c.categoryId,
          count: c._count.id,
          avgEmployees: c._avg.employees || 0,
          avgRevenue: c._avg.revenue || 0,
          avgHealthScore: c._avg.healthScore || 0,
        })),
        byStatus: byStatus.map((s) => ({
          statusId: s.statusId,
          count: s._count.id,
        })),
        byImportance: byImportance.map((i) => ({
          importance: i.importance,
          count: i._count.id,
        })),
        byType: byType.map((t) => ({
          type: t.type,
          count: t._count.id,
        })),
      },
      recentActivity: recent,
    };
  }

  /**
   * Generate health report
   */
  async generateHealthReport() {
    const [total, healthy, needsAttention, critical, byCategory, averageHealth] =
      await Promise.all([
        this.prisma.company.count({ where: { archived: false } }),
        this.prisma.company.count({
          where: {
            archived: false,
            healthScore: { gte: 70 },
          },
        }),
        this.prisma.company.count({
          where: {
            archived: false,
            healthScore: { gte: 50, lt: 70 },
          },
        }),
        this.prisma.company.count({
          where: {
            archived: false,
            healthScore: { lt: 50 },
          },
        }),
        this.prisma.company.groupBy({
          by: ['categoryId'],
          where: { archived: false },
          _avg: { healthScore: true },
          _count: { id: true },
        }),
        this.prisma.company.aggregate({
          where: { archived: false },
          _avg: { healthScore: true },
        }),
      ]);

    return {
      generatedAt: new Date().toISOString(),
      healthSummary: {
        total: total,
        healthy: healthy,
        needsAttention: needsAttention,
        critical: critical,
        averageHealth: averageHealth._avg.healthScore || 0,
      },
      healthByCategory: byCategory.map((c) => ({
        categoryId: c.categoryId,
        count: c._count.id,
        averageHealth: c._avg.healthScore || 0,
      })),
    };
  }

  /**
   * Generate import/export activity report
   */
  async generateActivityReport(days = 30) {
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);

    const [imports, exports, totalCompaniesAdded] = await Promise.all([
      this.prisma.importBatch.findMany({
        where: {
          createdAt: { gte: startDate },
        },
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.exportBatch.findMany({
        where: {
          createdAt: { gte: startDate },
        },
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.company.count({
        where: {
          createdAt: { gte: startDate },
          archived: false,
        },
      }),
    ]);

    return {
      generatedAt: new Date().toISOString(),
      period: {
        days,
        startDate,
        endDate: new Date(),
      },
      activity: {
        imports: imports.length,
        totalImportedRecords: imports.reduce((sum, i) => sum + (i.importedCount || 0), 0),
        totalUpdatedRecords: imports.reduce((sum, i) => sum + (i.updatedCount || 0), 0),
        exports: exports.length,
        totalExportedRecords: exports.reduce((sum, e) => sum + (e.recordCount || 0), 0),
        companiesAdded: totalCompaniesAdded,
      },
      recentImports: imports.slice(0, 10),
      recentExports: exports.slice(0, 10),
    };
  }

  /**
   * Generate attachment report
   */
  async generateAttachmentReport() {
    const [totalPhotos, totalDocuments, totalLogos, byCompany, largestCompanies] =
      await Promise.all([
        this.prisma.attachedFile.count({ where: { kind: 'photo' } }),
        this.prisma.documentFile.count(),
        this.prisma.logoFile.count(),
        this.prisma.company.groupBy({
          by: ['id'],
          where: { archived: false },
          _count: {
            photos: true,
            documents: true,
          },
          orderBy: {
            photos: 'desc',
          },
          take: 10,
        }),
        this.prisma.company.findMany({
          where: { archived: false },
          include: {
            photos: true,
            documents: true,
            logo: true,
          },
          orderBy: {
            photos: { _count: 'desc' },
          },
          take: 10,
          select: {
            id: true,
            name: true,
            photos: { select: { id: true, name: true, size: true } },
            documents: { select: { id: true, name: true, size: true } },
            logo: { select: { id: true, name: true } },
          },
        }),
      ]);

    return {
      generatedAt: new Date().toISOString(),
      totals: {
        totalPhotos,
        totalDocuments,
        totalLogos,
      },
      topCompaniesByPhotos: byCompany.map((c) => ({
        companyId: c.id,
        photoCount: c._count.photos,
        documentCount: c._count.documents,
      })),
      companiesWithMostAttachments: largestCompanies,
    };
  }

  /**
   * Generate data consistency report
   */
  async generateConsistencyReport() {
    const [companiesWithoutCategory, companiesWithoutStatus, duplicateNames, orphanedAttachments] =
      await Promise.all([
        this.prisma.company.count({
          where: {
            archived: false,
            categoryId: '',
          },
        }),
        this.prisma.company.count({
          where: {
            archived: false,
            statusId: '',
          },
        }),
        this.prisma.company.findMany({
          where: {
            archived: false,
          },
          select: {
            name: true,
            city: true,
            id: true,
          },
          distinct: ['name', 'city'],
        }),
        this.prisma.attachedFile.count({
          where: {
            company: {
              archived: true,
            },
          },
        }),
      ]);

    // Find actual duplicates
    const duplicates = await this.prisma.$queryRaw`
      SELECT name, city, COUNT(*) as count, ARRAY_AGG(id) as ids
      FROM "Company"
      WHERE archived = false
      GROUP BY name, city
      HAVING COUNT(*) > 1
    `;

    return {
      generatedAt: new Date().toISOString(),
      issues: {
        companiesWithoutCategory,
        companiesWithoutStatus,
        duplicateCompanies: duplicates.length,
        orphanedAttachments: orphanedAttachments,
      },
      duplicates: (duplicates as Array<{ name: string; city: string; count: number; ids: string[] }>).map(
        (d) => ({
          name: d.name,
          city: d.city,
          count: Number(d.count),
          companyIds: d.ids,
        }),
      ),
    };
  }
}
