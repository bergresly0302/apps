import {
  Controller,
  Post,
  Get,
  Param,
  Body,
  Query,
  ParseUUIDPipe,
  UseGuards,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiBearerAuth,
  ApiParam,
  ApiResponse,
  ApiBody,
} from '@nestjs/swagger';
import { SyncService } from './sync.service';
import { CreateSyncQueueDto, ResolveConflictDto, SyncHistoryDto } from './dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';

@ApiTags('Sync')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('sync')
export class SyncController {
  constructor(private readonly syncService: SyncService) {}

  @Post('queue')
  @ApiOperation({ summary: 'Queue a sync operation' })
  @ApiBody({ type: CreateSyncQueueDto })
  @ApiResponse({ status: 201, description: 'Sync queued' })
  async enqueue(@Body() queueItem: CreateSyncQueueDto) {
    return this.syncService.enqueueSync(queueItem);
  }

  @Post('process')
  @ApiOperation({ summary: 'Process pending sync queue' })
  @ApiResponse({ status: 200, description: 'Sync processed' })
  async processQueue(@Query('userId') userId?: string) {
    return this.syncService.processQueue(userId);
  }

  @Get('pending/:userId')
  @ApiOperation({ summary: 'Get pending sync count' })
  @ApiResponse({ status: 200, description: 'Pending sync count' })
  async getPendingCount(@Param('userId', ParseUUIDPipe) userId: string) {
    return this.syncService.getPendingSyncCount(userId);
  }

  @Get('history/:userId')
  @ApiOperation({ summary: 'Get sync history' })
  @ApiResponse({ status: 200, description: 'Sync history' })
  async getHistory(
    @Param('userId', ParseUUIDPipe) userId: string,
    @Query('limit') limit?: number,
  ) {
    return this.syncService.getSyncHistory(userId, limit);
  }

  @Post('resolve')
  @ApiOperation({ summary: 'Resolve a sync conflict' })
  @ApiBody({ type: ResolveConflictDto })
  @ApiResponse({ status: 200, description: 'Conflict resolved' })
  async resolveConflict(@Body() resolution: ResolveConflictDto) {
    return this.syncService.resolveConflict(resolution);
  }

  @Get('conflicts/:userId')
  @ApiOperation({ summary: 'Detect conflicts for user' })
  @ApiResponse({ status: 200, description: 'List of conflicts' })
  async detectConflicts(@Param('userId', ParseUUIDPipe) userId: string) {
    // Would need local changes to compare - placeholder for now
    return { conflicts: [], message: 'Provide local changes to detect conflicts' };
  }
}
