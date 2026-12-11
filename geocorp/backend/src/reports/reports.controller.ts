import {
  Controller,
  Get,
  Query,
  UseGuards,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiBearerAuth,
  ApiResponse,
  ApiQuery,
} from '@nestjs/swagger';
import { ReportsService } from './reports.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';

@ApiTags('Reports')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('reports')
export class ReportsController {
  constructor(private readonly reportsService: ReportsService) {}

  @Get('company-summary')
  @ApiOperation({ summary: 'Generate company summary report' })
  @ApiResponse({ status: 200, description: 'Company summary report' })
  async generateCompanySummary() {
    return this.reportsService.generateCompanySummaryReport();
  }

  @Get('health')
  @ApiOperation({ summary: 'Generate health report' })
  @ApiResponse({ status: 200, description: 'Health report' })
  async generateHealthReport() {
    return this.reportsService.generateHealthReport();
  }

  @Get('activity')
  @ApiOperation({ summary: 'Generate activity report' })
  @ApiQuery({ name: 'days', required: false, type: Number, description: 'Number of days to include' })
  @ApiResponse({ status: 200, description: 'Activity report' })
  async generateActivityReport(@Query('days') days?: number) {
    return this.reportsService.generateActivityReport(days || 30);
  }

  @Get('attachments')
  @ApiOperation({ summary: 'Generate attachment report' })
  @ApiResponse({ status: 200, description: 'Attachment report' })
  async generateAttachmentReport() {
    return this.reportsService.generateAttachmentReport();
  }

  @Get('consistency')
  @ApiOperation({ summary: 'Generate data consistency report' })
  @ApiResponse({ status: 200, description: 'Data consistency report' })
  async generateConsistencyReport() {
    return this.reportsService.generateConsistencyReport();
  }

  @Get('all')
  @ApiOperation({ summary: 'Generate all reports' })
  @ApiResponse({ status: 200, description: 'All reports' })
  async generateAllReports() {
    const [companySummary, health, activity, attachments, consistency] = await Promise.all([
      this.reportsService.generateCompanySummaryReport(),
      this.reportsService.generateHealthReport(),
      this.reportsService.generateActivityReport(),
      this.reportsService.generateAttachmentReport(),
      this.reportsService.generateConsistencyReport(),
    ]);

    return {
      generatedAt: new Date().toISOString(),
      companySummary,
      health,
      activity,
      attachments,
      consistency,
    };
  }
}
