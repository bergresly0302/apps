import {
  Controller,
  Get,
  Post,
  Delete,
  Param,
  Query,
  Body,
  ParseUUIDPipe,
  UseGuards,
  UseInterceptors,
  UploadedFile,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import {
  ApiTags,
  ApiOperation,
  ApiBearerAuth,
  ApiParam,
  ApiConsumes,
  ApiResponse,
  ApiBody,
} from '@nestjs/swagger';
import { AttachmentsService } from './attachments.service';
import { CreateAttachmentDto, ScanAttachmentsDto } from './dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';

@ApiTags('Attachments')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('companies/:companyId/attachments')
export class AttachmentsController {
  constructor(private readonly attachmentsService: AttachmentsService) {}

  // ============================================================================
  // Photos
  // ============================================================================

  @Get(':companyId/photos')
  @ApiOperation({ summary: 'Get all photos for a company' })
  @ApiResponse({ status: 200, description: 'List of photos' })
  @ApiResponse({ status: 404, description: 'Company not found' })
  async getPhotos(@Param('companyId', ParseUUIDPipe) companyId: string) {
    return this.attachmentsService.getPhotos(companyId);
  }

  @Post(':companyId/photos')
  @ApiOperation({ summary: 'Upload a photo for a company' })
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        file: {
          type: 'string',
          format: 'binary',
        },
        caption: { type: 'string' },
        isPrimary: { type: 'boolean' },
        isLogo: { type: 'boolean' },
      },
    },
  })
  @ApiResponse({ status: 201, description: 'Photo uploaded' })
  @ApiResponse({ status: 404, description: 'Company not found' })
  @UseInterceptors(FileInterceptor('file'))
  async uploadPhoto(
    @Param('companyId', ParseUUIDPipe) companyId: string,
    @UploadedFile() file: Express.Multer.File,
    @Body() options: CreateAttachmentDto,
  ) {
    if (!file) {
      throw new Error('No file uploaded');
    }
    return this.attachmentsService.uploadPhoto(companyId, file, options);
  }

  @Post(':photoId/primary')
  @ApiOperation({ summary: 'Set a photo as primary' })
  @ApiResponse({ status: 200, description: 'Photo set as primary' })
  @ApiResponse({ status: 404, description: 'Photo not found' })
  async setPrimaryPhoto(@Param('photoId', ParseUUIDPipe) photoId: string) {
    return this.attachmentsService.setPrimaryPhoto(photoId);
  }

  @Delete(':photoId')
  @ApiOperation({ summary: 'Delete a photo' })
  @ApiResponse({ status: 200, description: 'Photo deleted' })
  @ApiResponse({ status: 404, description: 'Photo not found' })
  async deletePhoto(@Param('photoId', ParseUUIDPipe) photoId: string) {
    return this.attachmentsService.deletePhoto(photoId);
  }

  // ============================================================================
  // Logo
  // ============================================================================

  @Get(':companyId/logo')
  @ApiOperation({ summary: 'Get company logo' })
  @ApiResponse({ status: 200, description: 'Logo file' })
  @ApiResponse({ status: 404, description: 'Logo not found' })
  async getLogo(@Param('companyId', ParseUUIDPipe) companyId: string) {
    return this.attachmentsService.getLogo(companyId);
  }

  @Post(':companyId/logo')
  @ApiOperation({ summary: 'Upload company logo' })
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        file: {
          type: 'string',
          format: 'binary',
        },
        caption: { type: 'string' },
      },
    },
  })
  @ApiResponse({ status: 201, description: 'Logo uploaded' })
  @ApiResponse({ status: 404, description: 'Company not found' })
  @UseInterceptors(FileInterceptor('file'))
  async uploadLogo(
    @Param('companyId', ParseUUIDPipe) companyId: string,
    @UploadedFile() file: Express.Multer.File,
    @Body() options: CreateAttachmentDto,
  ) {
    if (!file) {
      throw new Error('No file uploaded');
    }
    return this.attachmentsService.uploadLogo(companyId, file, options);
  }

  // ============================================================================
  // Documents
  // ============================================================================

  @Get(':companyId/documents')
  @ApiOperation({ summary: 'Get all documents for a company' })
  @ApiResponse({ status: 200, description: 'List of documents' })
  @ApiResponse({ status: 404, description: 'Company not found' })
  async getDocuments(@Param('companyId', ParseUUIDPipe) companyId: string) {
    return this.attachmentsService.getDocuments(companyId);
  }

  @Post(':companyId/documents')
  @ApiOperation({ summary: 'Upload a document for a company' })
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        file: {
          type: 'string',
          format: 'binary',
        },
        caption: { type: 'string' },
        documentType: { type: 'string' },
      },
    },
  })
  @ApiResponse({ status: 201, description: 'Document uploaded' })
  @ApiResponse({ status: 404, description: 'Company not found' })
  @UseInterceptors(FileInterceptor('file'))
  async uploadDocument(
    @Param('companyId', ParseUUIDPipe) companyId: string,
    @UploadedFile() file: Express.Multer.File,
    @Body() options: CreateAttachmentDto,
  ) {
    if (!file) {
      throw new Error('No file uploaded');
    }
    return this.attachmentsService.uploadDocument(companyId, file, options);
  }

  @Delete(':documentId')
  @ApiOperation({ summary: 'Delete a document' })
  @ApiResponse({ status: 200, description: 'Document deleted' })
  @ApiResponse({ status: 404, description: 'Document not found' })
  async deleteDocument(@Param('documentId', ParseUUIDPipe) documentId: string) {
    return this.attachmentsService.deleteDocument(documentId);
  }

  // ============================================================================
  // Attachment Scanning and Matching
  // ============================================================================

  @Post('scan')
  @ApiOperation({ summary: 'Scan and match attachments to companies' })
  @ApiBody({ type: ScanAttachmentsDto })
  @ApiResponse({ status: 200, description: 'Scanning results' })
  async scanAndMatch(@Body() scanDto: ScanAttachmentsDto) {
    const userId = scanDto.userId || 'system';
    return this.attachmentsService.scanAndMatchAttachments(userId, scanDto);
  }
}
