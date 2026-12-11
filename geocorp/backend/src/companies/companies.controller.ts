import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Patch,
  Param,
  Query,
  Body,
  ParseUUIDPipe,
  HttpCode,
  HttpStatus,
  UseGuards,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiQuery, ApiResponse } from '@nestjs/swagger';
import { CompaniesService } from './companies.service';
import { CreateCompanyDto, UpdateCompanyDto, QueryCompaniesDto } from './dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';

@ApiTags('Companies')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('companies')
export class CompaniesController {
  constructor(private readonly companiesService: CompaniesService) {}

  @Get()
  @ApiOperation({ summary: 'Get all companies with pagination and filtering' })
  @ApiQuery({ name: 'page', required: false, type: Number, description: 'Page number' })
  @ApiQuery({ name: 'limit', required: false, type: Number, description: 'Items per page (max 100)' })
  @ApiQuery({ name: 'search', required: false, type: String, description: 'Search query' })
  @ApiQuery({ name: 'categoryId', required: false, type: String, description: 'Filter by category' })
  @ApiQuery({ name: 'statusId', required: false, type: String, description: 'Filter by status' })
  @ApiQuery({ name: 'importance', required: false, type: String, description: 'Filter by importance' })
  @ApiQuery({ name: 'type', required: false, type: String, description: 'Filter by type' })
  @ApiQuery({ name: 'archived', required: false, type: Boolean, description: 'Include archived' })
  @ApiQuery({ name: 'sortBy', required: false, type: String, description: 'Sort field' })
  @ApiQuery({ name: 'sortOrder', required: false, type: String, description: 'Sort order' })
  @ApiQuery({ name: 'dateFrom', required: false, type: String, description: 'Filter from date' })
  @ApiQuery({ name: 'dateTo', required: false, type: String, description: 'Filter to date' })
  @ApiQuery({ name: 'healthMin', required: false, type: Number, description: 'Minimum health score' })
  @ApiQuery({ name: 'healthMax', required: false, type: Number, description: 'Maximum health score' })
  @ApiResponse({ status: 200, description: 'List of companies with pagination' })
  async findAll(@Query() query: QueryCompaniesDto) {
    return this.companiesService.findAll(query);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a company by ID' })
  @ApiResponse({ status: 200, description: 'Company details' })
  @ApiResponse({ status: 404, description: 'Company not found' })
  async findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.companiesService.findOne(id);
  }

  @Post()
  @ApiOperation({ summary: 'Create a new company' })
  @ApiResponse({ status: 201, description: 'Company created' })
  @ApiResponse({ status: 400, description: 'Company already exists or invalid data' })
  async create(@Body() createDto: CreateCompanyDto) {
    return this.companiesService.create(createDto);
  }

  @Put(':id')
  @ApiOperation({ summary: 'Update a company' })
  @ApiResponse({ status: 200, description: 'Company updated' })
  @ApiResponse({ status: 404, description: 'Company not found' })
  async update(@Param('id', ParseUUIDPipe) id: string, @Body() updateDto: UpdateCompanyDto) {
    return this.companiesService.update(id, updateDto);
  }

  @Patch(':id/archive')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Archive a company' })
  @ApiResponse({ status: 200, description: 'Company archived' })
  @ApiResponse({ status: 404, description: 'Company not found' })
  async archive(@Param('id', ParseUUIDPipe) id: string) {
    return this.companiesService.archive(id);
  }

  @Patch(':id/restore')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Restore an archived company' })
  @ApiResponse({ status: 200, description: 'Company restored' })
  @ApiResponse({ status: 404, description: 'Archived company not found' })
  async restore(@Param('id', ParseUUIDPipe) id: string) {
    return this.companiesService.restore(id);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Delete a company permanently' })
  @ApiResponse({ status: 200, description: 'Company deleted' })
  @ApiResponse({ status: 404, description: 'Company not found' })
  async delete(@Param('id', ParseUUIDPipe) id: string) {
    return this.companiesService.delete(id);
  }

  @Get('statistics')
  @ApiOperation({ summary: 'Get company statistics' })
  @ApiResponse({ status: 200, description: 'Statistics data' })
  async getStatistics() {
    return this.companiesService.getStatistics();
  }
}
