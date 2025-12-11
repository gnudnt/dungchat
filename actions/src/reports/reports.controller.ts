import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  UseGuards,
  Request,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiResponse } from '@nestjs/swagger';
import { ReportsService } from './reports.service';
import { CreateReportDto } from './dto/create-report.dto';

@ApiTags('Reports')
@Controller('reports')
@ApiBearerAuth()
export class ReportsController {
  constructor(private readonly reportsService: ReportsService) {}

  @Post()
  @ApiOperation({ summary: 'Create a new report' })
  @ApiResponse({ status: 201, description: 'Report created successfully' })
  @ApiResponse({ status: 400, description: 'Bad request - already reported' })
  @ApiResponse({ status: 404, description: 'Target not found' })
  async createReport(@Request() req: any, @Body() createReportDto: CreateReportDto) {
    // In real implementation, get userId from JWT token
    const userId = req.user?.id || 'mock-user-id';
    const report = await this.reportsService.createReport(userId, createReportDto);
    return {
      success: true,
      message: 'Report submitted successfully',
      data: report,
    };
  }

  @Get('my-reports')
  @ApiOperation({ summary: 'Get current user reports' })
  @ApiResponse({ status: 200, description: 'Reports retrieved successfully' })
  async getMyReports(@Request() req: any) {
    // In real implementation, get userId from JWT token
    const userId = req.user?.id || 'mock-user-id';
    const reports = await this.reportsService.getUserReports(userId);
    return {
      success: true,
      data: reports,
    };
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get report by ID' })
  @ApiResponse({ status: 200, description: 'Report retrieved successfully' })
  @ApiResponse({ status: 404, description: 'Report not found' })
  async getReport(@Param('id') id: string) {
    const report = await this.reportsService.getReportById(id);
    return {
      success: true,
      data: report,
    };
  }
}

