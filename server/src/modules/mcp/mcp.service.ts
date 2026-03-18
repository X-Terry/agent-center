import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { McpService } from './entities/mcp-service.entity';
import { CreateMcpDto } from './dto/create-mcp.dto';
import { UpdateMcpDto } from './dto/update-mcp.dto';

@Injectable()
export class McpServiceService {
    constructor(@InjectRepository(McpService) private readonly repo: Repository<McpService>) { }
    findAll(): Promise<McpService[]> { return this.repo.find(); }
    async findOne(id: string): Promise<McpService> {
        const entity = await this.repo.findOne({ where: { id } });
        if (!entity) throw new NotFoundException(`MCP Service #${id} not found`);
        return entity;
    }
    create(dto: CreateMcpDto): Promise<McpService> { return this.repo.save(this.repo.create(dto)); }
    async update(id: string, dto: UpdateMcpDto): Promise<McpService> { await this.findOne(id); await this.repo.update(id, dto); return this.findOne(id); }
    async remove(id: string): Promise<void> { await this.repo.remove(await this.findOne(id)); }
}
