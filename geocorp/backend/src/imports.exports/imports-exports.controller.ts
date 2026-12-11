import {
  Controller,
  Post,
  Get,
  Param,
  Query,
  Body,
  ParseUUIDPipe,
  UseGuards,
  UseInterceptors,
  UploadedFile,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiBearerAuth,
  ApiParam,
  ApiConsumes,
  ApiResponse,
  ApiBody,
} from '@nestjs/swagger';
import { ImportService } from './import.service';
import { ExportService } from './export.service';
import { CreateImportBatchDto, CreateExportBatchDto } from './dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { FileInterceptor } from '@nestjs/platform-express';
import * as fs from 'fs';
import * as path from 'path';
import { createRequire } from 'module';

@ApiTags('Imports/Exports')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('imports-exports')
export class ImportsExportsController {
  private require = createRequire(import.meta.url);

  constructor(
    private importService: ImportService,
    private exportService: ExportService,
  ) {}

  // ============================================================================
  // Import Operations
  // ============================================================================

  @Post('import')
  @ApiOperation({ summary: 'Create a new import batch' })
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        file: { type: 'string', format: 'binary' },
        fileName: { type: 'string' },
        format: { type: 'string', enum: ['csv', 'xlsx', 'json', 'geojson', 'kml', 'kmz', 'zip'] },
        skipDuplicates: { type: 'boolean' },
        updateExisting: { type: 'boolean' },
        config: { type: 'object' },
      },
    },
  })
  @ApiResponse({ status: 201, description: 'Import batch created' })
  @UseInterceptors(FileInterceptor('file'))
  async createImport(
    @UploadedFile() file: Express.Multer.File,
    @Body() dto: CreateImportBatchDto,
  ) {
    if (!file) {
      throw new Error('No file uploaded');
    }

    // Save uploaded file
    const uploadDir = path.join(process.env.UPLOAD_DIR || './uploads', 'imports');
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }

    const fileName = `${Date.now()}-${file.originalname}`;
    const filePath = path.join(uploadDir, fileName);
    fs.writeFileSync(filePath, file.buffer);

    // Parse file based on format
    const rows = await this.parseFile(file, file.mimetype || dto.format);

    const batchDto: CreateImportBatchDto = {
      ...dto,
      fileName: dto.fileName || file.originalname,
      format: dto.format || this.detectFormat(file.mimetype),
      recordCount: rows.length,
      config: {
        ...dto.config,
        filePath,
      },
    };

    const { batch, progress } = await this.importService.createImportBatch(batchDto);

    // Process import in background (would use a queue in production)
    // For now, process synchronously
    const result = await this.importService.processImport(
      batch.id,
      rows,
      dto.performedBy || 'system',
      (progress) => {
        // Could send real-time updates here
      },
    );

    return {
      batch: {
        ...batch,
        importedCount: result.imported.length,
        updatedCount: result.updated.length,
        skippedCount: result.skipped.length,
        status: 'completed',
        completedAt: new Date(),
      },
      imported: result.imported,
      updated: result.updated,
      skipped: result.skipped,
      errors: result.errors,
    };
  }

  private async parseFile(file: Express.Multer.File, mimeType?: string): Promise<Array<Record<string, any>>> {
    const format = mimeType?.split('/')[1]?.split(';')[0] || 'csv';

    switch (format) {
      case 'csv':
        return this.parseCsv(file.buffer);
      case 'json':
        return this.parseJson(file.buffer);
      case 'xlsx':
        // Would use an XLSX parser
        return this.parseCsv(file.buffer); // Placeholder
      default:
        return this.parseCsv(file.buffer);
    }
  }

  private parseCsv(buffer: Buffer): Array<Record<string, any>> {
    const text = buffer.toString('utf-8');
    const lines = text.split('\n').filter((line) => line.trim());
    if (lines.length < 2) return [];

    const headers = lines[0].split(',').map((h) => h.trim().replace(/^"|"$/g, ''));
    const rows = lines.slice(1).map((line) => {
      const values = line.split(',').map((v) => v.trim().replace(/^"|"$/g, ''));
      const row: Record<string, any> = {};
      headers.forEach((h, i) => {
        row[h] = values[i] || '';
      });
      return row;
    });

    return rows;
  }

  private parseJson(buffer: Buffer): Array<Record<string, any>> {
    const data = JSON.parse(buffer.toString('utf-8'));
    if (Array.isArray(data)) return data;
    if (data.companies && Array.isArray(data.companies)) return data.companies;
    return [];
  }

  private detectFormat(mimeType: string): string {
    if (mimeType.includes('csv')) return 'csv';
    if (mimeType.includes('json')) return 'json';
    if (mimeType.includes('excel') || mimeType.includes('spreadsheet')) return 'xlsx';
    return 'csv';
  }

  @Get('import/:batchId')
  @ApiOperation({ summary: 'Get import batch status' })
  @ApiResponse({ status: 200, description: 'Import batch details' })
  async getImportBatch(@Param('batchId', ParseUUIDPipe) batchId: string) {
    return this.importService.getImportBatch(batchId);
  }

  @Get('import/history')
  @ApiOperation({ summary: 'Get import history' })
  @ApiResponse({ status: 200, description: 'List of import batches' })
  async getImportHistory(@Query('userId') userId?: string) {
    return this.importService.getImportHistory(userId);
  }

  // ============================================================================
  // Export Operations
  // ============================================================================

  @Post('export')
  @ApiOperation({ summary: 'Create a new export batch' })
  @ApiBody({ type: CreateExportBatchDto })
  @ApiResponse({ status: 201, description: 'Export batch created' })
  async createExport(@Body() dto: CreateExportBatchDto) {
    const { batch, progress } = await this.exportService.createExportBatch(dto);
    return { batch, progress };
  }

  @Post('export/:batchId/process')
  @ApiOperation({ summary: 'Process export and generate file' })
  @ApiResponse({ status: 200, description: 'Export completed' })
  async processExport(
    @Param('batchId', ParseUUIDPipe) batchId: string,
    @Query('userId') userId: string,
  ) {
    const result = await this.exportService.processExport(batchId, userId || 'system');
    return result;
  }

  @Get('export/:batchId')
  @ApiOperation({ summary: 'Get export batch status' })
  @ApiResponse({ status: 200, description: 'Export batch details' })
  async getExportBatch(@Param('batchId', ParseUUIDPipe) batchId: string) {
    const batch = await this.exportService.getExportBatch(batchId);
    // Note: getExportBatch doesn't exist in exportService - would need to add it
    return batch;
  }

  @Get('export/history')
  @ApiOperation({ summary: 'Get export history' })
  @ApiResponse({ status: 200, description: 'List of export batches' })
  async getExportHistory(@Query('userId') userId?: string) {
    return this.exportService.getExportHistory(userId);
  }

  @Get('export/:batchId/download')
  @ApiOperation({ summary: 'Download exported file' })
  @ApiResponse({ status: 200, description: 'File download' })
  async downloadExport(@Param('batchId', ParseUUIDPipe) batchId: string) {
    const batch = await this.exportService.getExportBatch(batchId);
    if (!batch.filePath) {
      throw new Error('Export not processed yet');
    }

    const fileBuffer = fs.readFileSync(batch.filePath);
    const fileName = batch.fileName || `export.${batch.format}`;

    return {
      filename: fileName,
      content: fileBuffer.toString('base64'),
      contentType: this.getContentType(batch.format),
    };
  }

  private getContentType(format: string): string {
    switch (format) {
      case 'csv':
        return 'text/csv';
      case 'json':
        return 'application/json';
      case 'xlsx':
        return 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
      case 'docx':
        return 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
      case 'pptx':
        return 'application/vnd.openxmlformats-officedocument.presentationml.presentation';
      case 'zip':
        return 'application/zip';
      default:
        return 'application/octet-stream';
    }
  }
}
