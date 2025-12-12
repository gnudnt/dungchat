import {
  Controller,
  Get,
  Post,
  Put,
  Param,
  Query,
  Body,
  UseGuards,
  Request,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiBearerAuth,
  ApiResponse,
  ApiQuery,
} from '@nestjs/swagger';
import { AdminService } from './admin.service';
import { ReviewModerationDto } from './dto/review-moderation.dto';

@ApiTags('Admin')
@Controller('admin')
@ApiBearerAuth()
export class AdminController {
  constructor(private readonly adminService: AdminService) {}

  @Get('dashboard/stats')
  @ApiOperation({ summary: 'Get admin dashboard statistics' })
  @ApiResponse({ status: 200, description: 'Statistics retrieved successfully' })
  async getDashboardStats() {
    const stats = await this.adminService.getAdminStats();
    return {
      success: true,
      data: stats,
    };
  }

  @Get('moderations')
  @ApiOperation({ summary: 'Get all moderation reports' })
  @ApiQuery({ name: 'status', required: false, description: 'Filter by status' })
  @ApiQuery({ name: 'type', required: false, description: 'Filter by type' })
  @ApiQuery({ name: 'source', required: false, description: 'Filter by source' })
  @ApiQuery({ name: 'limit', required: false, description: 'Limit results' })
  @ApiQuery({ name: 'offset', required: false, description: 'Offset for pagination' })
  @ApiResponse({ status: 200, description: 'Moderation reports retrieved successfully' })
  async getModerationReports(
    @Query('status') status?: string,
    @Query('type') type?: string,
    @Query('source') source?: string,
    @Query('limit') limit?: string,
    @Query('offset') offset?: string,
  ) {
    const reports = await this.adminService.getModerationReports({
      status,
      type,
      source,
      limit: limit ? parseInt(limit) : undefined,
      offset: offset ? parseInt(offset) : undefined,
    });
    return {
      success: true,
      data: reports,
    };
  }

  @Get('moderations/:id')
  @ApiOperation({ summary: 'Get moderation report by ID' })
  @ApiResponse({ status: 200, description: 'Moderation report retrieved successfully' })
  @ApiResponse({ status: 404, description: 'Moderation report not found' })
  async getModerationReport(@Param('id') id: string) {
    const report = await this.adminService.getModerationReportById(id);
    return {
      success: true,
      data: report,
    };
  }

  @Put('moderations/:id/review')
  @ApiOperation({ summary: 'Review and resolve a moderation report' })
  @ApiResponse({ status: 200, description: 'Moderation report reviewed successfully' })
  @ApiResponse({ status: 403, description: 'Forbidden - not an admin' })
  @ApiResponse({ status: 404, description: 'Moderation report not found' })
  async reviewModerationReport(
    @Request() req: any,
    @Param('id') id: string,
    @Body() reviewDto: ReviewModerationDto,
  ) {
    // In real implementation, get userId from JWT token
    const reviewerId = req.user?.id || 'mock-admin-id';
    const reviewed = await this.adminService.reviewModerationReport(
      id,
      reviewerId,
      reviewDto,
    );
    return {
      success: true,
      message: 'Moderation report reviewed successfully',
      data: reviewed,
    };
  }

  @Get('violation-keywords')
  @ApiOperation({ summary: 'Get violation keywords' })
  @ApiQuery({ name: 'type', required: false, description: 'Filter by violation type' })
  @ApiResponse({ status: 200, description: 'Violation keywords retrieved successfully' })
  async getViolationKeywords(@Query('type') type?: string) {
    return await this.adminService.getViolationKeywords(type);
  }

  @Post('violation-keywords')
  @ApiOperation({ summary: 'Add a violation keyword' })
  @ApiResponse({ status: 201, description: 'Violation keyword added successfully' })
  async addViolationKeyword(
    @Body() body: { type: string; keyword: string },
  ) {
    return await this.adminService.addViolationKeyword(body.type, body.keyword);
  }

  @Post('violation-keywords/remove')
  @ApiOperation({ summary: 'Remove a violation keyword' })
  @ApiResponse({ status: 200, description: 'Violation keyword removed successfully' })
  async removeViolationKeyword(
    @Body() body: { type: string; keyword: string },
  ) {
    return await this.adminService.removeViolationKeyword(body.type, body.keyword);
  }
}

