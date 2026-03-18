import { Controller, Get, Post, Put, Delete, Param, Body, Headers } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiParam } from '@nestjs/swagger';
import { JwtService } from '@nestjs/jwt';
import { SkillService } from './skill.service';
import { CreateSkillDto } from './dto/create-skill.dto';
import { UpdateSkillDto } from './dto/update-skill.dto';
import { parseUserId } from '../../common/jwt-parser';

@ApiTags('skills')
@Controller('skills')
export class SkillController {
    constructor(
        private readonly service: SkillService,
        private readonly jwtService: JwtService,
    ) { }

    @ApiOperation({ summary: '获取当前用户的所有技能' })
    @Get()
    findAll(@Headers('authorization') auth: string) {
        const userId = parseUserId(auth, this.jwtService);
        return this.service.findAll(userId);
    }

    @ApiOperation({ summary: '根据 ID 获取技能' })
    @ApiParam({ name: 'id' })
    @Get(':id')
    findOne(@Param('id') id: string) { return this.service.findOne(id); }

    @ApiOperation({ summary: '创建技能' })
    @Post()
    create(@Headers('authorization') auth: string, @Body() dto: CreateSkillDto) {
        const userId = parseUserId(auth, this.jwtService);
        return this.service.create(dto, userId);
    }

    @ApiOperation({ summary: '更新技能' })
    @ApiParam({ name: 'id' })
    @Put(':id')
    update(@Headers('authorization') auth: string, @Param('id') id: string, @Body() dto: UpdateSkillDto) {
        const userId = parseUserId(auth, this.jwtService);
        return this.service.update(id, dto, userId);
    }

    @ApiOperation({ summary: '删除技能' })
    @ApiParam({ name: 'id' })
    @Delete(':id')
    remove(@Headers('authorization') auth: string, @Param('id') id: string) {
        const userId = parseUserId(auth, this.jwtService);
        return this.service.remove(id, userId);
    }
}
