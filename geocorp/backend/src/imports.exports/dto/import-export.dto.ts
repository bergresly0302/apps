import { IsString, IsNumber, IsOptional, IsBoolean, IsEnum, IsObject, IsArray } from 'class-validator';

export class CreateImportBatchDto {
  @IsString()
  @IsOptional()
  fileName?: string;

  @IsEnum(['csv', 'xlsx', 'json', 'geojson', 'kml', 'kmz', 'zip'])
  @IsOptional()
  format?: string;

  @IsNumber()
  @IsOptional()
  recordCount?: number;

  @IsBoolean()
  @IsOptional()
  skipDuplicates?: boolean = true;

  @IsBoolean()
  @IsOptional()
  updateExisting?: boolean = false;

  @IsObject()
  @IsOptional()
  config?: Record<string, any>;

  @IsString()
  @IsOptional()
  performedBy?: string = 'system';
}

export class CreateExportBatchDto {
  @IsString()
  fileName: string;

  @IsEnum(['csv', 'xlsx', 'json', 'docx', 'pptx', 'zip'])
  format: string;

  @IsNumber()
  @IsOptional()
  recordCount?: number;

  @IsEnum(['all', 'filtered', 'selected'])
  @IsOptional()
  scope?: string = 'all';

  @IsObject()
  @IsOptional()
  filterConfig?: Record<string, any>;

  @IsString()
  @IsOptional()
  performedBy?: string = 'system';
}

export class ImportProgressDto {
  batchId: string;
  status: string;
  processed: number;
  total: number;
  imported: number;
  updated: number;
  skipped: number;
  percentage: number;
  errorMessage?: string;
  startedAt?: string;
  completedAt?: string;
}

export class ExportProgressDto {
  batchId: string;
  status: string;
  recordCount: number;
  sizeBytes: number;
  percentage: number;
  startedAt?: string;
  completedAt?: string;
}
