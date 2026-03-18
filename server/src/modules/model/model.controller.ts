import { Controller, Get, Post, Put, Delete, Param, Body, HttpCode } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiParam } from '@nestjs/swagger';
import { ModelService } from './model.service';
import { CreateModelDto } from './dto/create-model.dto';
import { UpdateModelDto } from './dto/update-model.dto';
import { TestModelDto } from './dto/test-model.dto';

@ApiTags('models')
@Controller('models')
export class ModelController {
    constructor(private readonly service: ModelService) { }

    @ApiOperation({ summary: '获取所有模型连接' })
    @Get() findAll() { return this.service.findAll(); }

    @ApiOperation({ summary: '根据 ID 获取模型连接' })
    @ApiParam({ name: 'id' })
    @Get(':id') findOne(@Param('id') id: string) { return this.service.findOne(id); }

    @ApiOperation({ summary: '创建模型连接' })
    @Post() create(@Body() dto: CreateModelDto) { return this.service.create(dto); }

    @ApiOperation({ summary: '更新模型连接' })
    @ApiParam({ name: 'id' })
    @Put(':id') update(@Param('id') id: string, @Body() dto: UpdateModelDto) { return this.service.update(id, dto); }

    @ApiOperation({ summary: '删除模型连接' })
    @ApiParam({ name: 'id' })
    @Delete(':id') remove(@Param('id') id: string) { return this.service.remove(id); }

    @ApiOperation({ summary: '测试模型连接可用性', description: '向 /models 端点发送请求，验证 baseUrl + apiKey 是否可访问' })
    @Post('test')
    @HttpCode(200)
    testConnection(@Body() dto: TestModelDto) { return this.service.testConnection(dto); }
}
