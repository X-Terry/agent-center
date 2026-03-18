import { Controller, Get, Post, Put, Delete, Param, Body } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiParam } from '@nestjs/swagger';
import { McpServiceService } from './mcp.service';
import { CreateMcpDto } from './dto/create-mcp.dto';
import { UpdateMcpDto } from './dto/update-mcp.dto';

@ApiTags('mcp-services')
@Controller('mcp-services')
export class McpController {
    constructor(private readonly service: McpServiceService) { }

    @ApiOperation({ summary: '获取所有 MCP 服务' })
    @Get() findAll() { return this.service.findAll(); }

    @ApiOperation({ summary: '根据 ID 获取 MCP 服务' })
    @ApiParam({ name: 'id' })
    @Get(':id') findOne(@Param('id') id: string) { return this.service.findOne(id); }

    @ApiOperation({ summary: '创建 MCP 服务' })
    @Post() create(@Body() dto: CreateMcpDto) { return this.service.create(dto); }

    @ApiOperation({ summary: '更新 MCP 服务' })
    @ApiParam({ name: 'id' })
    @Put(':id') update(@Param('id') id: string, @Body() dto: UpdateMcpDto) { return this.service.update(id, dto); }

    @ApiOperation({ summary: '删除 MCP 服务' })
    @ApiParam({ name: 'id' })
    @Delete(':id') remove(@Param('id') id: string) { return this.service.remove(id); }
}
