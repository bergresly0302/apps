import { Injectable, Logger } from '@nestjs/common';
import { S3Client, PutObjectCommand, GetObjectCommand, DeleteObjectCommand, ListObjectsV2Command } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { PrismaService } from '../prisma/prisma.service';

export interface StorageConfig {
  type: 'local' | 's3' | 'gcs';
  bucket?: string;
  region?: string;
  endpoint?: string;
  accessKeyId?: string;
  secretAccessKey?: string;
  basePath?: string;
}

@Injectable()
export class StorageService {
  private readonly logger = new Logger(StorageService.name);
  private s3Client: S3Client | null = null;
  private config: StorageConfig;

  constructor(private prisma: PrismaService) {
    this.config = {
      type: (process.env.STORAGE_TYPE || 'local') as 'local' | 's3' | 'gcs',
      bucket: process.env.S3_BUCKET || 'geocorp-attachments',
      region: process.env.AWS_REGION || 'us-east-1',
      endpoint: process.env.S3_ENDPOINT,
      accessKeyId: process.env.AWS_ACCESS_KEY_ID,
      secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
      basePath: process.env.UPLOAD_BASE_PATH || '/app/uploads',
    };

    if (this.config.type === 's3' && this.config.accessKeyId && this.config.secretAccessKey) {
      this.s3Client = new S3Client({
        region: this.config.region,
        endpoint: this.config.endpoint,
        credentials: {
          accessKeyId: this.config.accessKeyId,
          secretAccessKey: this.config.secretAccessKey,
        },
      });
    }
  }

  /**
   * Upload a file to storage
   */
  async uploadFile(
    companyId: string,
    type: 'photos' | 'documents' | 'logo',
    fileName: string,
    buffer: Buffer,
    mimeType: string,
    options?: { width?: number; height?: number },
  ): Promise<{
    path: string;
    url: string;
    key: string;
    size: number;
    mimeType: string;
  }> {
    const key = this.generateKey(companyId, type, fileName);

    if (this.config.type === 's3' && this.s3Client) {
      return this.uploadToS3(key, buffer, mimeType);
    } else {
      return this.uploadToLocal(companyId, type, fileName, buffer, mimeType, options);
    }
  }

  /**
   * Generate presigned URL for file access
   */
  async getDownloadUrl(companyId: string, type: string, fileName: string, expiresIn = 3600): Promise<string> {
    const key = this.generateKey(companyId, type as 'photos' | 'documents' | 'logo', fileName);

    if (this.config.type === 's3' && this.s3Client) {
      const command = new GetObjectCommand({
        Bucket: this.config.bucket!,
        Key: key,
      });
      return getSignedUrl(this.s3Client, command, { expiresIn });
    } else {
      // Local storage - return direct URL or file path
      const filePath = path.join(this.config.basePath!, key);
      return `/uploads/${key}`; // Would need proper serving
    }
  }

  /**
   * Delete a file from storage
   */
  async deleteFile(companyId: string, type: string, fileName: string): Promise<void> {
    const key = this.generateKey(companyId, type as 'photos' | 'documents' | 'logo', fileName);

    if (this.config.type === 's3' && this.s3Client) {
      await this.s3Client.send(new DeleteObjectCommand({
        Bucket: this.config.bucket!,
        Key: key,
      }));
    } else {
      const filePath = path.join(this.config.basePath!, key);
      const fs = await import('fs');
      if (fs.existsSync(filePath)) {
        fs.unlinkSync(filePath);
      }
    }
  }

  /**
   * List files in a folder
   */
  async listFiles(companyId: string, type: string): Promise<Array<{ key: string; name: string; size: number; lastModified: Date }>> {
    const prefix = this.generateKey(companyId, type as 'photos' | 'documents' | 'logo', '');

    if (this.config.type === 's3' && this.s3Client) {
      const command = new ListObjectsV2Command({
        Bucket: this.config.bucket!,
        Prefix: prefix,
      });
      const result = await this.s3Client.send(command);
      return (result.Contents || []).map((obj) => ({
        key: obj.Key!,
        name: obj.Key!.split('/').pop() || '',
        size: obj.Size || 0,
        lastModified: obj.LastModified || new Date(),
      }));
    } else {
      const folderPath = path.join(this.config.basePath!, prefix);
      const fs = await import('fs');
      if (!fs.existsSync(folderPath)) {
        return [];
      }
      const files = fs.readdirSync(folderPath);
      return files.map((name) => {
        const filePath = path.join(folderPath, name);
        const stat = fs.statSync(filePath);
        return {
          key: path.join(prefix, name),
          name,
          size: stat.size,
          lastModified: stat.mtime,
        };
      });
    }
  }

  /**
   * Generate storage key for a file
   */
  private generateKey(companyId: string, type: 'photos' | 'documents' | 'logo', fileName: string): string {
    const date = new Date().toISOString().split('T')[0];
    return `companies/${companyId}/${type}/${date}/${fileName}`;
  }

  /**
   * Upload to S3
   */
  private async uploadToS3(key: string, buffer: Buffer, mimeType: string): Promise<any> {
    if (!this.s3Client || !this.config.bucket) {
      throw new Error('S3 not configured');
    }

    await this.s3Client.send(new PutObjectCommand({
      Bucket: this.config.bucket,
      Key: key,
      Body: buffer,
      ContentType: mimeType,
    }));

    return {
      path: `s3://${this.config.bucket}/${key}`,
      url: `https://${this.config.bucket}.s3.${this.config.region}.amazonaws.com/${key}`,
      key,
      size: buffer.length,
      mimeType,
    };
  }

  /**
   * Upload to local storage
   */
  private async uploadToLocal(
    companyId: string,
    type: 'photos' | 'documents' | 'logo',
    fileName: string,
    buffer: Buffer,
    mimeType: string,
    options?: { width?: number; height?: number },
  ): Promise<any> {
    const key = this.generateKey(companyId, type, fileName);
    const filePath = path.join(this.config.basePath!, key);

    // Ensure directory exists
    const dir = path.dirname(filePath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }

    // Save file
    fs.writeFileSync(filePath, buffer);

    return {
      path: filePath,
      url: `/uploads/${key}`,
      key,
      size: buffer.length,
      mimeType,
    };
  }
}

// Import fs and path for local storage
import * as fs from 'fs';
import * as path from 'path';
