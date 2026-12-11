import { IsString, IsEnum, IsObject, IsOptional, IsArray } from 'class-validator';

export class CreateSyncQueueDto {
  @IsString()
  userId: string;

  @IsString()
  entityType: 'company' | 'attachment' | 'category' | 'status' | 'document';

  @IsString()
  entityId: string;

  @IsEnum(['create', 'update', 'delete'])
  operation: 'create' | 'update' | 'delete';

  @IsObject()
  data: Record<string, unknown>;
}

export class ResolveConflictDto {
  @IsString()
  conflictId: string;

  @IsString()
  userId: string;

  @IsString()
  entityType: string;

  @IsString()
  entityId: string;

  @IsEnum(['local', 'server', 'merge'])
  strategy: 'local' | 'server' | 'merge';

  @IsObject()
  @IsOptional()
  localData?: Record<string, unknown>;

  @IsObject()
  @IsOptional()
  serverData?: Record<string, unknown>;

  @IsObject()
  @IsOptional()
  mergedData?: Record<string, unknown>;
}

export class SyncHistoryDto {
  @IsOptional()
  @IsString()
  userId?: string;

  @IsOptional()
  @IsNumber()
  limit?: number = 50;
}

export class ConflictInfo {
  entityType: string;
  entityId: string;
  localData: Record<string, unknown>;
  serverData: Record<string, unknown>;
  localUpdatedAt: string;
  serverUpdatedAt: string;
  status: 'conflict' | 'resolved';
}
