import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ModelConnection } from './entities/model-connection.entity';
import { CreateModelDto } from './dto/create-model.dto';
import { UpdateModelDto } from './dto/update-model.dto';
import { TestModelDto } from './dto/test-model.dto';

@Injectable()
export class ModelService {
    constructor(@InjectRepository(ModelConnection) private readonly repo: Repository<ModelConnection>) { }

    findAll(): Promise<ModelConnection[]> { return this.repo.find(); }

    async findOne(id: string): Promise<ModelConnection> {
        const entity = await this.repo.findOne({ where: { id } });
        if (!entity) throw new NotFoundException(`Model #${id} not found`);
        return entity;
    }

    create(dto: CreateModelDto): Promise<ModelConnection> { return this.repo.save(this.repo.create(dto)); }

    async update(id: string, dto: UpdateModelDto): Promise<ModelConnection> {
        await this.findOne(id);
        await this.repo.update(id, dto);
        return this.findOne(id);
    }

    async remove(id: string): Promise<void> { await this.repo.remove(await this.findOne(id)); }

    /**
     * 测试模型连接可用性
     * - OpenAI: GET {baseUrl}/models → data[].id
     * - Ollama: GET {baseUrl}/api/tags → models[].name
     */
    async testConnection(dto: TestModelDto): Promise<{ success: boolean; message: string; models?: string[] }> {
        const { baseUrl, apiKey, protocol } = dto;
        const isOllama = protocol?.toLowerCase() === 'ollama';
        const cleanUrl = baseUrl.replace(/\/$/, '');

        const headers: Record<string, string> = { 'Content-Type': 'application/json' };
        if (apiKey) headers['Authorization'] = `Bearer ${apiKey}`;

        const testUrl = isOllama ? `${cleanUrl}/api/tags` : `${cleanUrl}/models`;

        try {
            const response = await fetch(testUrl, {
                method: 'GET',
                headers,
                signal: AbortSignal.timeout(8000),
            });

            if (!response.ok) {
                return {
                    success: false,
                    message: `连接失败：HTTP ${response.status} ${response.statusText}`,
                };
            }

            const data = await response.json() as any;
            let models: string[];
            if (isOllama) {
                // Ollama: { models: [{ name, model, ... }] }
                models = (data?.models ?? []).map((m: any) => m.name ?? m.model ?? '').filter(Boolean);
            } else {
                // OpenAI: { data: [{ id, ... }] }
                models = (data?.data ?? []).map((m: any) => m.id ?? m.name ?? '').filter(Boolean);
            }

            return {
                success: true,
                message: `连接成功！共发现 ${models.length} 个可用模型`,
                models: models.slice(0, 10),
            };
        } catch (err: any) {
            const msg = err?.name === 'TimeoutError'
                ? '连接超时（8s），请检查 Base URL 是否可访问'
                : `连接失败：${err?.message ?? '未知错误'}`;
            return { success: false, message: msg };
        }
    }
}
