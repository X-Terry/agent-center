import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { McpService } from './entities/mcp-service.entity';

export interface ToolCallResult {
    toolName: string;
    data: any;
    error?: string;
}

@Injectable()
export class McpExecutorService {
    private readonly logger = new Logger(McpExecutorService.name);

    constructor(
        @InjectRepository(McpService) private readonly repo: Repository<McpService>,
    ) { }

    /**
     * 将 MCP 服务 ID 列表转为 OpenAI Function Calling 的 tools 定义
     * 单一服务原则：每个 MCP 服务 = 一个 Tool
     */
    async buildToolsFromMcpIds(mcpIds: string[]): Promise<any[]> {
        if (!mcpIds?.length) return [];
        const services = await this.repo.findByIds(mcpIds);
        return services.map(svc => this.serviceToOpenAITool(svc));
    }

    /**
     * 执行 tool_call（AI 返回的工具调用指令）
     * toolName 即服务名（sanitize 后）
     */
    async executeTool(toolName: string, args: Record<string, any>): Promise<ToolCallResult> {
        // 还原 sanitize 前的服务名（空格→下划线的逆映射，模糊查找）
        const svc = await this.findServiceByToolName(toolName);
        if (!svc) {
            return { toolName, data: null, error: `MCP 服务 "${toolName}" 未找到` };
        }

        try {
            let data: any;
            switch (svc.connectionType) {
                case 'RestApi':   data = await this.callRestApi(svc, args); break;
                case 'SSE':       data = await this.callSSE(svc, args); break;
                case 'StreamHTTP':data = await this.callStreamHTTP(svc, args); break;
                default: data = { error: `不支持的连接类型: ${svc.connectionType}` };
            }
            return { toolName, data };
        } catch (err: any) {
            this.logger.error(`[McpExecutor] 调用 ${toolName} 失败: ${err.message}`);
            return { toolName, data: null, error: err.message };
        }
    }

    // ── RestAPI 调用（单一端点） ─────────────────────────────────────
    private async callRestApi(svc: McpService, args: Record<string, any>): Promise<any> {
        const cfg = svc.config;
        if (!cfg?.baseUrl || !cfg?.path) throw new Error(`RestApi 服务 "${svc.name}" 未配置 baseUrl 或 path`);

        const headers: Record<string, string> = { 'Content-Type': 'application/json', ...(cfg.headers ?? {}) };
        if (svc.apiKey) headers['Authorization'] = `Bearer ${svc.apiKey}`;

        const method = (cfg.method ?? 'GET').toUpperCase();
        const baseUrl = cfg.baseUrl.replace(/\/$/, '');
        let url = `${baseUrl}${cfg.path}`;
        let body: string | undefined;

        if (method === 'GET' || method === 'DELETE') {
            const qs = new URLSearchParams(
                Object.fromEntries(Object.entries(args).filter(([, v]) => v !== undefined && v !== ''))
            ).toString();
            if (qs) url += `?${qs}`;
        } else {
            body = JSON.stringify(args);
        }

        this.logger.log(`[McpExecutor] ${method} ${url}`);
        const resp = await fetch(url, { method, headers, body, signal: AbortSignal.timeout(15000) });
        if (!resp.ok) throw new Error(`HTTP ${resp.status}: ${(await resp.text()).slice(0, 200)}`);
        return resp.json();
    }

    // ── SSE 调用 ─────────────────────────────────────────────────────
    private async callSSE(svc: McpService, args: Record<string, any>): Promise<any> {
        const url = svc.config?.url;
        if (!url) throw new Error(`SSE 服务 "${svc.name}" 未配置 url`);
        const qs = new URLSearchParams(args as any).toString();
        const resp = await fetch(`${url}${qs ? '?' + qs : ''}`, {
            headers: { Accept: 'text/event-stream', ...(svc.config?.headers ?? {}) },
            signal: AbortSignal.timeout(10000),
        });
        const text = await resp.text();
        const match = text.match(/^data:\s*(.+)$/m);
        return match ? JSON.parse(match[1]) : { raw: text };
    }

    // ── StreamHTTP 调用 ───────────────────────────────────────────────
    private async callStreamHTTP(svc: McpService, args: Record<string, any>): Promise<any> {
        const url = svc.config?.url;
        if (!url) throw new Error(`StreamHTTP 服务 "${svc.name}" 未配置 url`);
        const method = svc.config?.method ?? 'POST';
        const bodyTemplate = svc.config?.bodyTemplate;
        const body = bodyTemplate
            ? bodyTemplate.replace(/\{\{(\w+)\}\}/g, (_, k) => String(args[k] ?? ''))
            : JSON.stringify(args);
        const resp = await fetch(url, {
            method,
            headers: { 'Content-Type': 'application/json', ...(svc.config?.headers ?? {}) },
            body,
            signal: AbortSignal.timeout(15000),
        });
        return resp.json();
    }

    // ── OpenAI Tool 定义（单服务=单 Tool）────────────────────────────
    private serviceToOpenAITool(svc: McpService): any {
        const properties: Record<string, any> = {};
        const required: string[] = [];

        if (svc.connectionType === 'RestApi') {
            for (const p of svc.config?.params ?? []) {
                properties[p.key] = { type: 'string', description: p.description };
                if (p.required) required.push(p.key);
            }
        }

        return {
            type: 'function',
            function: {
                name: this.sanitizeName(svc.name),
                description: svc.description || svc.name,
                parameters: { type: 'object', properties, required },
            },
        };
    }

    private sanitizeName(name: string): string {
        return name.replace(/[^a-zA-Z0-9_\u4e00-\u9fa5]/g, '_');
    }

    private async findServiceByToolName(toolName: string): Promise<McpService | null> {
        const all = await this.repo.find();
        return all.find(s => this.sanitizeName(s.name) === toolName) ?? null;
    }
}
