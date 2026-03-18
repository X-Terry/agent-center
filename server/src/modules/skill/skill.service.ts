import { Injectable, NotFoundException, ForbiddenException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Skill } from './entities/skill.entity';
import { CreateSkillDto } from './dto/create-skill.dto';
import { UpdateSkillDto } from './dto/update-skill.dto';

@Injectable()
export class SkillService {
    constructor(@InjectRepository(Skill) private readonly repo: Repository<Skill>) { }

    /** 仅返回当前用户创建的技能 */
    findAll(userId: string): Promise<Skill[]> {
        return this.repo.find({ where: { creatorId: userId }, order: { createdAt: 'DESC' } });
    }

    async findOne(id: string): Promise<Skill> {
        const entity = await this.repo.findOne({ where: { id } });
        if (!entity) throw new NotFoundException(`Skill #${id} not found`);
        return entity;
    }

    /** 创建时绑定创建者 */
    create(dto: CreateSkillDto, userId: string): Promise<Skill> {
        return this.repo.save(this.repo.create({ ...dto, creatorId: userId }));
    }

    async update(id: string, dto: UpdateSkillDto, userId: string): Promise<Skill> {
        const skill = await this.findOne(id);
        if (skill.creatorId && skill.creatorId !== userId) throw new ForbiddenException('无权限修改此技能');
        await this.repo.update(id, dto);
        return this.findOne(id);
    }

    async remove(id: string, userId: string): Promise<void> {
        const skill = await this.findOne(id);
        if (skill.creatorId && skill.creatorId !== userId) throw new ForbiddenException('无权限删除此技能');
        await this.repo.remove(skill);
    }
}

