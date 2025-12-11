import { Injectable, NotFoundException, ForbiddenException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { ModerationService } from '../moderation/moderation.service';
import { ViolationDetectionService } from '../moderation/violation-detection.service';
import { ReviewModerationDto, ModerationAction } from './dto/review-moderation.dto';
import { AdminStatsDto } from './dto/admin-stats.dto';

@Injectable()
export class AdminService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly moderationService: ModerationService,
    private readonly violationDetection: ViolationDetectionService,
  ) { }

  /**
   * Get all moderation reports with filters
   */
  async getModerationReports(filters: {
    status?: string;
    type?: string;
    source?: string;
    limit?: number;
    offset?: number;
  }) {
    return this.prisma.moderation.findMany({
      where: {
        ...(filters.status && { status: filters.status as any }),
        ...(filters.type && { type: filters.type }),
        ...(filters.source && { source: filters.source }),
      },
      take: filters.limit || 50,
      skip: filters.offset || 0,
      orderBy: { createdAt: 'desc' },
      include: {
        target: {
          include: {
            profile: true,
          },
        },
        reporter: {
          include: {
            profile: true,
          },
        },
        reviewer: {
          include: {
            profile: true,
          },
        },
        message: true,
        comment: true,
        post: true,
      },
    });

    // Mock data (commented out - now using database)
    // return [];
  }

  /**
   * Get moderation report by ID
   */
  async getModerationReportById(reportId: string) {
    const report = await this.prisma.moderation.findUnique({
      where: { id: reportId },
      include: {
        target: {
          include: {
            profile: true,
          },
        },
        reporter: {
          include: {
            profile: true,
          },
        },
        reviewer: {
          include: {
            profile: true,
          },
        },
        message: true,
        comment: true,
        post: true,
        logs: {
          include: {
            admin: {
              include: {
                profile: true,
              },
            },
          },
          orderBy: { createdAt: 'desc' },
        },
      },
    });

    if (!report) {
      throw new NotFoundException(`Moderation report with ID ${reportId} not found`);
    }

    return report;

    // Mock data (commented out - now using database)
    /*
    return {
      id: reportId,
      status: 'PENDING',
    };
    */
  }

  /**
   * Review and resolve a moderation report
   */
  async reviewModerationReport(
    reportId: string,
    reviewerId: string,
    reviewDto: ReviewModerationDto,
  ) {
    // Verify reviewer is admin
    const isAdmin = await this.verifyAdmin(reviewerId);
    if (!isAdmin) {
      throw new ForbiddenException('Only admins can review moderation reports');
    }

    // Get the report
    const report = await this.getModerationReportById(reportId);
    if (!report) {
      throw new NotFoundException(`Moderation report with ID ${reportId} not found`);
    }

    // Review the moderation
    const reviewed = await this.moderationService.reviewModeration(
      reportId,
      reviewerId,
      reviewDto.action,
      reviewDto.note,
    );

    // When DB is available, create moderation log:
    /*
    await this.prisma.moderationLog.create({
      data: {
        moderationId: reportId,
        adminId: reviewerId,
        action: reviewDto.action,
        note: reviewDto.note,
      },
    });
    */

    return reviewed;
  }

  /**
   * Get admin dashboard statistics
   */
  async getAdminStats(): Promise<AdminStatsDto> {
    const [
      pendingReports,
      resolvedReports,
      violationsToday,
      activeUsers,
      reportsByType,
      reportsByStatus,
    ] = await Promise.all([
      this.prisma.moderation.count({
        where: { status: 'PENDING' },
      }),
      this.prisma.moderation.count({
        where: { status: 'RESOLVED' },
      }),
      this.prisma.moderation.count({
        where: {
          createdAt: {
            gte: new Date(new Date().setHours(0, 0, 0, 0)),
          },
        },
      }),
      this.prisma.user.count({
        where: { isActive: true },
      }),
      this.prisma.moderation.groupBy({
        by: ['type'],
        _count: true,
      }),
      this.prisma.moderation.groupBy({
        by: ['status'],
        _count: true,
      }),
    ]);

    const reportsByTypeMap: Record<string, number> = {};
    reportsByType.forEach((item) => {
      reportsByTypeMap[item.type] = item._count;
    });

    const reportsByStatusMap: Record<string, number> = {};
    reportsByStatus.forEach((item) => {
      reportsByStatusMap[item.status] = item._count;
    });

    return {
      pendingReports,
      resolvedReports,
      violationsToday,
      activeUsers,
      reportsByType: reportsByTypeMap,
      reportsByStatus: reportsByStatusMap,
    };

    // Mock data (commented out - now using database)
    /*
    return {
      pendingReports: 0,
      resolvedReports: 0,
      violationsToday: 0,
      activeUsers: 0,
      reportsByType: {},
      reportsByStatus: {},
    };
    */
  }

  /**
   * Manage violation keywords
   */
  async addViolationKeyword(type: string, keyword: string) {
    this.violationDetection.addViolationKeyword(type as any, keyword);
    return {
      success: true,
      message: 'Violation keyword added successfully',
    };
  }

  async removeViolationKeyword(type: string, keyword: string) {
    this.violationDetection.removeViolationKeyword(type as any, keyword);
    return {
      success: true,
      message: 'Violation keyword removed successfully',
    };
  }

  async getViolationKeywords(type?: string) {
    const keywords = this.violationDetection.getViolationKeywords(type as any);
    return {
      success: true,
      data: keywords,
    };
  }

  /**
   * Verify if user is admin
   */
  private async verifyAdmin(userId: string): Promise<boolean> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: { role: true },
    });

    return user?.role?.name === 'ADMIN';

    // Mock (commented out - now using database)
    // return true;
  }
}

