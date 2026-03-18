import { Injectable, NotFoundException, ForbiddenException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { Agent } from './entities/agent.entity';
import { CreateAgentDto } from './dto/create-agent.dto';
import { UpdateAgentDto } from './dto/update-agent.dto';
import { Skill } from '../skill/entities/skill.entity';
import { McpService as McpServiceEntity } from '../mcp/entities/mcp-service.entity';

@Injectable()
export class AgentService {
    constructor(
        @InjectRepository(Agent)
        private readonly agentRepository: Repository<Agent>,
        @InjectRepository(Skill)
        private readonly skillRepository: Repository<Skill>,
        @InjectRepository(McpServiceEntity)
        private readonly mcpRepository: Repository<McpServiceEntity>,
    ) { }

    /** 仅返回当前用户创建的智能体 */
    async findAll(userId: string): Promise<Agent[]> {
        return this.agentRepository.find({
            where: { creator: { id: userId } },
            relations: ['skills', 'mcpServices', 'modelConnection', 'creator'],
        });
    }

    async findOne(id: string): Promise<Agent> {
        const agent = await this.agentRepository.findOne({
            where: { id },
            relations: ['skills', 'mcpServices', 'modelConnection', 'creator'],
        });
        if (!agent) throw new NotFoundException(`Agent #${id} not found`);
        return agent;
    }

    /** 创建时绑定创建者 */
    async create(dto: CreateAgentDto, userId: string): Promise<Agent> {
        const agent = this.agentRepository.create({
            name: dto.name,
            description: dto.description,
            domain: dto.domain,
            instructions: dto.instructions,
            icon: dto.icon,
            externalUrl: dto.externalUrl,
            creator: { id: userId } as any,
            modelConnection: dto.modelConnectionId ? { id: dto.modelConnectionId } as any : null,
        });

        // 处理 M2M 关联
        agent.skills = dto.skillIds?.length
            ? await this.skillRepository.findBy({ id: In(dto.skillIds) })
            : [];
        agent.mcpServices = dto.mcpServiceIds?.length
            ? await this.mcpRepository.findBy({ id: In(dto.mcpServiceIds) })
            : [];

        return this.agentRepository.save(agent);
    }

    /**
     * 更新 agent：
     * - 使用 RelationQueryBuilder.addAndRemove 直接操作中间表，规避 TypeORM save M2M 问题
     */
    async update(id: string, dto: UpdateAgentDto, userId: string): Promise<Agent> {
        // 0. 验证 agent 存在并校验权限
        const agent = await this.findOne(id);
        if (agent.creator?.id && agent.creator.id !== userId) throw new ForbiddenException('无权限修改此智能体');
        console.log('[AgentService.update] DTO:', JSON.stringify(dto));

        // 1. 更新普通标量字段（含 modelConnectionId → modelConnection 外键）
        const { skillIds, mcpServiceIds, modelConnectionId, ...scalarFields } = dto as any;
        if (Object.keys(scalarFields).length) {
            Object.assign(agent, scalarFields);
        }
        // 单独处理 modelConnection 外键
        if (modelConnectionId !== undefined) {
            agent.modelConnection = modelConnectionId ? { id: modelConnectionId } as any : null;
        }
        await this.agentRepository.save(agent);

        // 2. 更新技能 M2M（直接操作中间表）
        if (Array.isArray(skillIds)) {
            const newSkills = skillIds.length
                ? await this.skillRepository.findBy({ id: In(skillIds) })
                : [];
            const existingIds = agent.skills.map(s => s.id);
            const newIds = newSkills.map(s => s.id);

            await this.agentRepository
                .createQueryBuilder()
                .relation(Agent, 'skills')
                .of(agent.id)
                .addAndRemove(newIds, existingIds);

            console.log('[AgentService.update] 技能更新完成 →', newIds);
        }

        // 3. 更新 MCP M2M（直接操作中间表）
        if (Array.isArray(mcpServiceIds)) {
            const newMcps = mcpServiceIds.length
                ? await this.mcpRepository.findBy({ id: In(mcpServiceIds) })
                : [];
            const existingIds = agent.mcpServices.map(m => m.id);
            const newIds = newMcps.map(m => m.id);

            await this.agentRepository
                .createQueryBuilder()
                .relation(Agent, 'mcpServices')
                .of(agent.id)
                .addAndRemove(newIds, existingIds);

            console.log('[AgentService.update] MCP 更新完成 →', newIds);
        }

        // 4. 重新加载返回最新状态
        return this.findOne(id);
    }

    async remove(id: string, userId: string): Promise<void> {
        const agent = await this.findOne(id);
        if (agent.creator?.id && agent.creator.id !== userId) throw new ForbiddenException('无权限删除此智能体');
        await this.agentRepository.remove(agent);
    }
}

