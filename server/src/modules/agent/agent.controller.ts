import { Controller, Get, Post, Put, Delete, Param, Body, Headers } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiParam, ApiBody } from '@nestjs/swagger';
import { JwtService } from '@nestjs/jwt';
import { AgentService } from './agent.service';
import { CreateAgentDto } from './dto/create-agent.dto';
import { UpdateAgentDto } from './dto/update-agent.dto';
import { parseUserId } from '../../common/jwt-parser';

@ApiTags('agents')
@Controller('agents')
export class AgentController {
    constructor(
        private readonly agentService: AgentService,
        private readonly jwtService: JwtService,
    ) { }

    @ApiOperation({ summary: '获取当前用户的所有智能体' })
    @Get()
    findAll(@Headers('authorization') auth: string) {
        const userId = parseUserId(auth, this.jwtService);
        return this.agentService.findAll(userId);
    }

    @ApiOperation({ summary: '根据 ID 获取智能体' })
    @ApiParam({ name: 'id', description: '智能体 UUID' })
    @Get(':id')
    findOne(@Param('id') id: string) {
        return this.agentService.findOne(id);
    }

    @ApiOperation({ summary: '创建智能体' })
    @Post()
    create(@Headers('authorization') auth: string, @Body() dto: CreateAgentDto) {
        const userId = parseUserId(auth, this.jwtService);
        return this.agentService.create(dto, userId);
    }

    @ApiOperation({ summary: '更新智能体' })
    @ApiParam({ name: 'id', description: '智能体 UUID' })
    @Put(':id')
    update(@Headers('authorization') auth: string, @Param('id') id: string, @Body() dto: UpdateAgentDto) {
        const userId = parseUserId(auth, this.jwtService);
        return this.agentService.update(id, dto, userId);
    }

    @ApiOperation({ summary: '删除智能体' })
    @ApiParam({ name: 'id', description: '智能体 UUID' })
    @Delete(':id')
    remove(@Headers('authorization') auth: string, @Param('id') id: string) {
        const userId = parseUserId(auth, this.jwtService);
        return this.agentService.remove(id, userId);
    }
}
