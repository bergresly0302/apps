import { IsString, IsOptional, IsBoolean } from 'class-validator';

export class CreateAttachmentDto {
  @IsString()
  companyId: string;

  @IsString()
  @IsOptional()
  caption?: string;

  @IsBoolean()
  @IsOptional()
  isPrimary?: boolean;

  @IsBoolean()
  @IsOptional()
  isLogo?: boolean;
}

export class ScanAttachmentsDto {
  @IsString()
  @IsOptional()
  userId: string;

  @IsString({ each: true })
  @IsOptional()
  filePaths?: string[];

  @IsOptional()
  folders?: Array<{
    path: string;
    type: 'images' | 'allImages' | 'documents' | 'email';
  }>;
}
