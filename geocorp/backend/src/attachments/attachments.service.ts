import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../common/prisma/prisma.service';
import { CreateAttachmentDto, UpdateAttachmentDto, ScanAttachmentsDto } from './dto';
import { AttachmentMatchingService } from './attachment-matching.service';
import * as fs from 'fs';
import * as path from 'path';
import { v4 as uuidv4 } from 'uuid';

@Injectable()
export class AttachmentsService {
  constructor(
    private prisma: PrismaService,
    private matching: AttachmentMatchingService,
  ) {}

  private getUploadPath(companyId: string, type: 'photos' | 'documents' | 'logo') {
    return path.join(process.env.UPLOAD_DIR || './uploads', 'companies', companyId, type);
  }

  // ============================================================================
  // Photo Management
  // ============================================================================

  async getPhotos(companyId: string) {
    const company = await this.prisma.company.findUnique({
      where: { id: companyId },
      include: {
        photos: {
          orderBy: { createdAt: 'desc' },
        },
      },
    });

    if (!company) {
      throw new NotFoundException(`Company with ID ${companyId} not found`);
    }

    return company.photos;
  }

  async getPhoto(photoId: string) {
    const photo = await this.prisma.attachedFile.findUnique({
      where: { id: photoId, kind: 'photo' },
    });

    if (!photo) {
      throw new NotFoundException(`Photo with ID ${photoId} not found`);
    }

    return photo;
  }

  async uploadPhoto(companyId: string, file: Express.Multer.File, options?: {
    caption?: string;
    isPrimary?: boolean;
    isLogo?: boolean;
  }) {
    const company = await this.prisma.company.findUnique({
      where: { id: companyId },
    });

    if (!company) {
      throw new NotFoundException(`Company with ID ${companyId} not found`);
    }

    // Create upload directory if it doesn't exist
    const uploadPath = this.getUploadPath(companyId, 'photos');
    if (!fs.existsSync(uploadPath)) {
      fs.mkdirSync(uploadPath, { recursive: true });
    }

    // Generate unique filename
    const ext = path.extname(file.originalname);
    const fileName = `${Date.now()}-${uuidv4()}${ext}`;
    const filePath = path.join(uploadPath, fileName);
    const relativePath = path.join('companies', companyId, 'photos', fileName).replace(/\\/g, '/');

    // Save file
    fs.writeFileSync(filePath, file.buffer);

    // Get image dimensions if possible
    let width: number | null = null;
    let height: number | null = null;
    try {
      const sharp = await import('sharp');
      const metadata = await sharp(file.buffer).metadata();
      width = metadata.width;
      height = metadata.height;
    } catch {
      // Sharp not available, skip dimensions
    }

    // If this is the primary photo, unset other primary photos
    if (options?.isPrimary) {
      await this.prisma.attachedFile.updateMany({
        where: { companyId, isPrimary: true },
        data: { isPrimary: false },
      });
    }

    // If this is the logo, unset other logos
    if (options?.isLogo) {
      const existingLogo = await this.prisma.logoFile.findUnique({
        where: { companyId },
      });
      if (existingLogo) {
        await this.prisma.logoFile.delete({ where: { id: existingLogo.id } });
      }
    }

    // Create database record
    const photo = await this.prisma.attachedFile.create({
      data: {
        companyId,
        name: file.originalname,
        path: filePath,
        relativePath: relativePath,
        size: file.size,
        mimeType: file.mimetype,
        width,
        height,
        caption: options?.caption || '',
        isPrimary: options?.isPrimary || false,
        isLogo: options?.isLogo || false,
        storageType: 'local',
        storagePath: relativePath,
      },
    });

    return photo;
  }

  async setPrimaryPhoto(photoId: string) {
    const photo = await this.prisma.attachedFile.findUnique({
      where: { id: photoId },
    });

    if (!photo) {
      throw new NotFoundException(`Photo with ID ${photoId} not found`);
    }

    // Unset all primary photos for this company
    await this.prisma.attachedFile.updateMany({
      where: { companyId: photo.companyId, isPrimary: true },
      data: { isPrimary: false },
    });

    // Set this photo as primary
    return this.prisma.attachedFile.update({
      where: { id: photoId },
      data: { isPrimary: true },
    });
  }

  async deletePhoto(photoId: string) {
    const photo = await this.prisma.attachedFile.findUnique({
      where: { id: photoId },
    });

    if (!photo) {
      throw new NotFoundException(`Photo with ID ${photoId} not found`);
    }

    // Delete file from disk
    if (fs.existsSync(photo.path)) {
      fs.unlinkSync(photo.path);
    }

    // Delete database record
    await this.prisma.attachedFile.delete({
      where: { id: photoId },
    });

    return { success: true };
  }

  // ============================================================================
  // Logo Management
  // ============================================================================

  async getLogo(companyId: string) {
    const logo = await this.prisma.logoFile.findUnique({
      where: { companyId },
    });

    return logo;
  }

  async uploadLogo(companyId: string, file: Express.Multer.File, options?: {
    caption?: string;
  }) {
    const company = await this.prisma.company.findUnique({
      where: { id: companyId },
    });

    if (!company) {
      throw new NotFoundException(`Company with ID ${companyId} not found`);
    }

    // Delete existing logo if any
    const existingLogo = await this.prisma.logoFile.findUnique({
      where: { companyId },
    });
    if (existingLogo) {
      if (fs.existsSync(existingLogo.path)) {
        fs.unlinkSync(existingLogo.path);
      }
      await this.prisma.logoFile.delete({ where: { id: existingLogo.id } });
    }

    // Create upload directory if it doesn't exist
    const uploadPath = this.getUploadPath(companyId, 'logo');
    if (!fs.existsSync(uploadPath)) {
      fs.mkdirSync(uploadPath, { recursive: true });
    }

    // Generate unique filename
    const ext = path.extname(file.originalname);
    const fileName = `logo${ext}`;
    const filePath = path.join(uploadPath, fileName);
    const relativePath = path.join('companies', companyId, 'logo', fileName).replace(/\\/g, '/');

    // Save file
    fs.writeFileSync(filePath, file.buffer);

    // Get image dimensions
    let width: number | null = null;
    let height: number | null = null;
    try {
      const sharp = await import('sharp');
      const metadata = await sharp(file.buffer).metadata();
      width = metadata.width;
      height = metadata.height;
    } catch {
      // Skip dimensions
    }

    // Create database record
    const logo = await this.prisma.logoFile.create({
      data: {
        companyId,
        name: file.originalname,
        path: filePath,
        relativePath: relativePath,
        size: file.size,
        mimeType: file.mimetype,
        width,
        height,
        caption: options?.caption || '',
        storageType: 'local',
        storagePath: relativePath,
      },
    });

    return logo;
  }

  // ============================================================================
  // Document Management
  // ============================================================================

  async getDocuments(companyId: string) {
    const company = await this.prisma.company.findUnique({
      where: { id: companyId },
      include: {
        documents: {
          orderBy: { createdAt: 'desc' },
        },
      },
    });

    if (!company) {
      throw new NotFoundException(`Company with ID ${companyId} not found`);
    }

    return company.documents;
  }

  async uploadDocument(companyId: string, file: Express.Multer.File, options?: {
    caption?: string;
    documentType?: string;
  }) {
    const company = await this.prisma.company.findUnique({
      where: { id: companyId },
    });

    if (!company) {
      throw new NotFoundException(`Company with ID ${companyId} not found`);
    }

    // Create upload directory if it doesn't exist
    const uploadPath = this.getUploadPath(companyId, 'documents');
    if (!fs.existsSync(uploadPath)) {
      fs.mkdirSync(uploadPath, { recursive: true });
    }

    // Generate unique filename
    const ext = path.extname(file.originalname);
    const fileName = `${Date.now()}-${uuidv4()}${ext}`;
    const filePath = path.join(uploadPath, fileName);
    const relativePath = path.join('companies', companyId, 'documents', fileName).replace(/\\/g, '/');

    // Save file
    fs.writeFileSync(filePath, file.buffer);

    // Create database record
    const document = await this.prisma.documentFile.create({
      data: {
        companyId,
        name: file.originalname,
        path: filePath,
        relativePath: relativePath,
        size: file.size,
        mimeType: file.mimetype,
        caption: options?.caption || '',
        documentType: options?.documentType || '',
        storageType: 'local',
        storagePath: relativePath,
      },
    });

    return document;
  }

  async deleteDocument(documentId: string) {
    const document = await this.prisma.documentFile.findUnique({
      where: { id: documentId },
    });

    if (!document) {
      throw new NotFoundException(`Document with ID ${documentId} not found`);
    }

    // Delete file from disk
    if (fs.existsSync(document.path)) {
      fs.unlinkSync(document.path);
    }

    // Delete database record
    await this.prisma.documentFile.delete({
      where: { id: documentId },
    });

    return { success: true };
  }

  // ============================================================================
  // Attachment Scanning and Matching
  // ============================================================================

  async scanAndMatchAttachments(userId: string, scanDto: ScanAttachmentsDto) {
    const { filePaths, folders } = scanDto;

    // Get all active companies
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

    // Get user's matching configuration
    const config = await this.matching.getUserConfig(userId);

    const matched: Array<{
      companyId: string;
      companyName: string;
      filePath: string;
      source: 'images' | 'allImages' | 'documents' | 'email';
    }> = [];
    const unmatched: Array<{
      filePath: string;
      reason: string;
      source: string;
    }> = [];
    const ambiguous: Array<{
      filePath: string;
      matchedCompanies: string[];
      source: string;
    }> = [];

    // Scan files
    for (const filePath of filePaths) {
      const fileName = filePath.split('/').pop() ?? filePath;
      
      // Determine folder type
      const folderType = this.detectFolderType(filePath);

      // Match to company
      const companyId = this.matching.matchFileToCompany(filePath, companies, config);

      if (companyId) {
        const company = companies.find((c) => c.id === companyId);
        matched.push({
          companyId,
          companyName: company?.name || 'Unknown',
          filePath,
          source: folderType,
        });
      } else {
        // Check for ambiguity
        const potentialMatches = companies.filter((c) => this.potentialMatch(filePath, c, config));
        if (potentialMatches.length > 1) {
          ambiguous.push({
            filePath,
            matchedCompanies: potentialMatches.map((c) => c.id),
            source: folderType,
          });
        } else {
          unmatched.push({
            filePath,
            reason: 'No matching company found',
            source: folderType,
          });
        }
      }
    }

    // Also scan folders if provided
    if (folders && folders.length > 0) {
      for (const folder of folders) {
        const folderFiles = this.listFilesInFolder(folder.path);
        for (const file of folderFiles) {
          const fullPath = path.join(folder.path, file);
          const companyId = this.matching.matchFileToCompany(fullPath, companies, config);

          if (companyId) {
            const company = companies.find((c) => c.id === companyId);
            matched.push({
              companyId,
              companyName: company?.name || 'Unknown',
              filePath: fullPath,
              source: folder.type,
            });
          }
        }
      }
    }

    return {
      matched,
      unmatched,
      ambiguous,
      summary: {
        totalFiles: filePaths.length + (folders?.reduce((sum, f) => sum + (this.listFilesInFolder(f.path).length || 0), 0) || 0),
        matchedCount: matched.length,
        unmatchedCount: unmatched.length,
        ambiguousCount: ambiguous.length,
      },
    };
  }

  private detectFolderType(filePath: string): 'images' | 'allImages' | 'documents' | 'unknown' {
    const parts = filePath.replace(/\\/g, '/').split('/');
    const top = parts[0]?.toLowerCase();
    if (top === 'images') return 'images';
    if (top === 'all_images') return 'allImages';
    if (top === 'documents' || top === 'docs') return 'documents';
    return 'unknown';
  }

  private potentialMatch(
    filePath: string,
    company: {
      id: string;
      name: string;
      city: string;
      ipAddress: string;
      port: string;
      username: string;
      password: string;
      serialNumber: string;
      registerCode: string;
      email: string;
    },
    config: AttachmentMatchConfig,
  ): boolean {
    const fileName = filePath.split('/').pop() ?? filePath;
    const fileNameLower = fileName.toLowerCase();

    if (config.ipAddress && company.ipAddress && fileNameLower.includes(company.ipAddress.toLowerCase())) {
      return true;
    }
    if (config.port && company.port && fileNameLower.includes(`_${company.port}_`)) {
      return true;
    }
    if (config.username && company.username && fileNameLower.includes(company.username.toLowerCase())) {
      return true;
    }
    if (config.serialNumber && company.serialNumber && fileNameLower.includes(company.serialNumber.toLowerCase())) {
      return true;
    }
    if (config.registerCode && company.registerCode && fileNameLower.includes(company.registerCode.toLowerCase())) {
      return true;
    }
    if (config.email && company.email) {
      const domain = company.email.toLowerCase().split('@')[1];
      if (domain && fileNameLower.includes(domain)) {
        return true;
      }
    }
    if (config.name && fileNameLower.includes(company.name.toLowerCase())) {
      return true;
    }
    if (config.city && fileNameLower.includes(company.city.toLowerCase())) {
      return true;
    }

    return false;
  }

  private listFilesInFolder(folderPath: string): string[] {
    try {
      return fs.readdirSync(folderPath).filter((f) => !fs.statSync(path.join(folderPath, f)).isDirectory());
    } catch {
      return [];
    }
  }
}
