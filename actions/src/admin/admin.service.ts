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
    // TODO: Consider caching this data with TTL of 1 hour for better performance
    const [
      pendingReports,
      resolvedReports,
      violationsToday,
      activeUsers,
      reportsByType,
      reportsByStatus,
      // Analytics data
      subjectsData,
      levelsData,
      learningGoalsData,
      studyStylesData,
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
      // Get popular subjects (optimized query with JOIN)
      this.prisma.profile.groupBy({
        by: ['tagSubjectId'],
        _count: true,
        orderBy: {
          _count: {
            tagSubjectId: 'desc',
          },
        },
      }),
      // Get popular levels
      this.prisma.profile.groupBy({
        by: ['tagLevelId'],
        _count: true,
        orderBy: {
          _count: {
            tagLevelId: 'desc',
          },
        },
      }),
      // Get popular learning goals
      this.prisma.profile.groupBy({
        by: ['tagLearningGoalId'],
        _count: true,
        orderBy: {
          _count: {
            tagLearningGoalId: 'desc',
          },
        },
      }),
      // Get popular study styles
      this.prisma.profile.groupBy({
        by: ['tagStudyStyleId'],
        _count: true,
        orderBy: {
          _count: {
            tagStudyStyleId: 'desc',
          },
        },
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

    // Process analytics data - get tag names and calculate percentages
    const totalProfiles = activeUsers; // Assuming each active user has a profile

    // Helper function to process trend data
    const processTrendData = async (
      data: Array<{ _count: number;[key: string]: any }>,
      tagIdField: string,
      tagModel: any,
    ) => {
      const items = await Promise.all(
        data.map(async (item) => {
          const tagId = item[tagIdField];
          if (!tagId) return null;

          const tag = await tagModel.findUnique({
            where: { id: tagId },
          });

          return {
            name: tag?.name || 'Unknown',
            count: item._count,
            percentage: totalProfiles > 0 ? Math.round((item._count / totalProfiles) * 100) : 0,
          };
        }),
      );

      return items.filter((item) => item !== null);
    };

    const [popularSubjects, popularLevels, popularLearningGoals, popularStudyStyles] =
      await Promise.all([
        processTrendData(subjectsData, 'tagSubjectId', this.prisma.tagSubject),
        processTrendData(levelsData, 'tagLevelId', this.prisma.tagLevel),
        processTrendData(learningGoalsData, 'tagLearningGoalId', this.prisma.tagLearningGoal),
        processTrendData(studyStylesData, 'tagStudyStyleId', this.prisma.tagStudyStyle),
      ]);

    return {
      pendingReports,
      resolvedReports,
      violationsToday,
      activeUsers,
      reportsByType: reportsByTypeMap,
      reportsByStatus: reportsByStatusMap,
      popularSubjects,
      popularLevels,
      popularLearningGoals,
      popularStudyStyles,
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

    // Convert Map to plain object for JSON serialization
    let data: any;
    if (keywords instanceof Map) {
      data = Object.fromEntries(keywords);
    } else {
      data = keywords;
    }

    return {
      success: true,
      data,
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

