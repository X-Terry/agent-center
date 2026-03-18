import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Agent } from '../agent/entities/agent.entity';
import { McpExecutorService } from '../mcp/mcp-executor.service';

export interface ChatMessage {
    role: 'system' | 'user' | 'assistant' | 'tool';
    content: string | null;
    tool_calls?: any[];
    tool_call_id?: string;
    name?: string;
}

export interface AiReplyResult {
    content: string;
    toolCalls: Array<{ tool: string; args: any; result: any }>;
}

@Injectable()
export class AgentAiService {
    private readonly logger = new Logger(AgentAiService.name);

    constructor(
        @InjectRepository(Agent) private readonly agentRepo: Repository<Agent>,
        private readonly mcpExecutor: McpExecutorService,
    ) { }

    // ── 公共：加载 Agent 上下文 ─────────────────────────────────────
    async loadAgentContext(agentId: string): Promise<{
        agent: Agent;
        systemContent: string;
        tools: any[];
        modelConn: any;
    }> {
        const agent = await this.agentRepo.findOne({
            where: { id: agentId },
            relations: ['skills', 'mcpServices', 'modelConnection'],
        });
        if (!agent) throw new Error(`Agent ${agentId} not found`);

        const systemContent = this.buildSystemPrompt(agent);
        const mcpIds = agent.mcpServices?.map(m => m.id) ?? [];
        const tools = await this.mcpExecutor.buildToolsFromMcpIds(mcpIds);
        const modelConn = agent.modelConnection;

        return { agent, systemContent, tools, modelConn };
    }

    /**
     * 非流式对话（保留兼容性）
     */
    async chat(agentId: string, history: ChatMessage[], userMsg: string): Promise<AiReplyResult> {
        const { systemContent, tools, modelConn } = await this.loadAgentContext(agentId);

        if (!modelConn) {
            return { content: '⚠️ 该智能体未配置模型连接，请在后台管理中为其关联一个模型。', toolCalls: [] };
        }

        const messages: ChatMessage[] = [
            { role: 'system', content: systemContent },
            ...history.filter(m => m.role !== 'system'),
            { role: 'user', content: userMsg },
        ];

        const toolCallLog: Array<{ tool: string; args: any; result: any }> = [];
        let finalContent = '';

        for (let round = 0; round < 5; round++) {
            const resp = await this.callLLM(modelConn, messages, tools.length ? tools : undefined);

            if (resp.finish_reason === 'tool_calls' && resp.message?.tool_calls?.length) {
                messages.push({ role: 'assistant', content: null, tool_calls: resp.message.tool_calls });
                for (const tc of resp.message.tool_calls) {
                    const fnName = tc.function.name;
                    const fnArgs = JSON.parse(tc.function.arguments || '{}');
                    this.logger.log(`[AgentAI] Tool Call: ${fnName}(${JSON.stringify(fnArgs)})`);
                    const result = await this.mcpExecutor.executeTool(fnName, fnArgs);
                    toolCallLog.push({ tool: fnName, args: fnArgs, result: result.data ?? result.error });
                    messages.push({
                        role: 'tool', tool_call_id: tc.id, name: fnName,
                        content: JSON.stringify(result.data ?? { error: result.error }),
                    });
                }
            } else {
                finalContent = resp.message?.content ?? '';
                break;
            }
        }
        return { content: finalContent, toolCalls: toolCallLog };
    }

    /**
     * 流式对话：Tool Calling 轮次非流式，最终回复流式 SSE
     * 通过 onChunk 回调向上层推送增量 token
     * 返回完整回复内容供调用方入库
     */
    async chatStream(
        agentId: string,
        history: ChatMessage[],
        userMsg: string,
        onChunk: (chunk: string) => void,
        onToolStart?: (toolName: string) => void,
    ): Promise<{ content: string; toolCalls: Array<{ tool: string; args: any; result: any }> }> {
        const { systemContent, tools, modelConn } = await this.loadAgentContext(agentId);

        if (!modelConn) {
            const msg = '⚠️ 该智能体未配置模型连接，请在后台管理中为其关联一个模型。';
            onChunk(msg);
            return { content: msg, toolCalls: [] };
        }

        const messages: ChatMessage[] = [
            { role: 'system', content: systemContent },
            ...history.filter(m => m.role !== 'system'),
            { role: 'user', content: userMsg },
        ];

        const toolCallLog: Array<{ tool: string; args: any; result: any }> = [];

        // Tool Calling 轮次（最多 4 轮，预留第 5 轮给流式回复）
        for (let round = 0; round < 5; round++) {
            // 最后一轮或无工具时直接走流式
            const hasTools = tools.length > 0;
            const isLastRound = round === 4;

            if (!hasTools || isLastRound) {
                // 最终流式回复
                const finalContent = await this.callLLMStream(modelConn, messages, undefined, onChunk);
                return { content: finalContent, toolCalls: toolCallLog };
            }

            // 非流式探测是否需要 tool_call
            const resp = await this.callLLM(modelConn, messages, tools);

            if (resp.finish_reason === 'tool_calls' && resp.message?.tool_calls?.length) {
                messages.push({ role: 'assistant', content: null, tool_calls: resp.message.tool_calls });

                for (const tc of resp.message.tool_calls) {
                    const fnName = tc.function.name;
                    const fnArgs = JSON.parse(tc.function.arguments || '{}');
                    this.logger.log(`[AgentAI][Stream] Tool: ${fnName}`);
                    onToolStart?.(fnName);

                    const result = await this.mcpExecutor.executeTool(fnName, fnArgs);
                    toolCallLog.push({ tool: fnName, args: fnArgs, result: result.data ?? result.error });
                    messages.push({
                        role: 'tool', tool_call_id: tc.id, name: fnName,
                        content: JSON.stringify(result.data ?? { error: result.error }),
                    });
                }
                // 继续下一轮（此时无需传 tools，让模型自由作答）
            } else {
                // 模型直接给出非 tool 回复（非流式），包装后推送
                const content = resp.message?.content ?? '';
                onChunk(content);
                return { content, toolCalls: toolCallLog };
            }
        }

        return { content: '', toolCalls: toolCallLog };
    }

    // ── 构建系统提示词 ──────────────────────────────────────────────
    private buildSystemPrompt(agent: Agent): string {
        const lines: string[] = [];
        if (agent.instructions) lines.push(agent.instructions);
        if (agent.skills?.length) {
            lines.push('\n## 可用技能\n');
            for (const skill of agent.skills) {
                lines.push(`### ${skill.name}\n${skill.aiPrompt ?? skill.description ?? ''}`);
            }
        }
        return lines.join('\n');
    }

    // ── 非流式调用 ───────────────────────────────────────────────────
    private async callLLM(
        model: { baseUrl: string; modelId: string; apiKey?: string; protocol?: string },
        messages: ChatMessage[],
        tools?: any[],
    ): Promise<{ finish_reason: string; message: any }> {
        const { endpoint, headers } = this.buildRequestParams(model);
        const body: any = { model: model.modelId, messages };
        if (tools?.length) { body.tools = tools; body.tool_choice = 'auto'; }

        const resp = await fetch(endpoint, {
            method: 'POST', headers, body: JSON.stringify(body),
            signal: AbortSignal.timeout(60000),
        });
        if (!resp.ok) {
            const txt = await resp.text();
            throw new Error(`LLM Error HTTP ${resp.status}: ${txt.slice(0, 300)}`);
        }
        const data: any = await resp.json();
        const choice = data.choices?.[0];
        return { finish_reason: choice?.finish_reason ?? 'stop', message: choice?.message };
    }

    // ── 流式调用（SSE 解析）────────────────────────────────────────
    private async callLLMStream(
        model: { baseUrl: string; modelId: string; apiKey?: string; protocol?: string },
        messages: ChatMessage[],
        tools: any[] | undefined,
        onChunk: (chunk: string) => void,
    ): Promise<string> {
        const { endpoint, headers } = this.buildRequestParams(model);
        const body: any = { model: model.modelId, messages, stream: true };
        if (tools?.length) { body.tools = tools; body.tool_choice = 'auto'; }

        this.logger.debug(`[AgentAI] Stream → POST ${endpoint}`);

        const resp = await fetch(endpoint, {
            method: 'POST', headers, body: JSON.stringify(body),
            signal: AbortSignal.timeout(120000),
        });
        if (!resp.ok) {
            const txt = await resp.text();
            throw new Error(`LLM Stream Error HTTP ${resp.status}: ${txt.slice(0, 300)}`);
        }

        // 读取 SSE 流
        const reader = resp.body!.getReader();
        const decoder = new TextDecoder();
        let fullContent = '';
        let buffer = '';

        while (true) {
            const { done, value } = await reader.read();
            if (done) break;

            buffer += decoder.decode(value, { stream: true });
            const lines = buffer.split('\n');
            buffer = lines.pop() ?? ''; // 保留未完整的行

            for (const line of lines) {
                const trimmed = line.trim();
                if (!trimmed || trimmed === 'data: [DONE]') continue;
                if (!trimmed.startsWith('data: ')) continue;

                try {
                    const json = JSON.parse(trimmed.slice(6));
                    const delta = json.choices?.[0]?.delta?.content;
                    if (delta) {
                        fullContent += delta;
                        onChunk(delta);
                    }
                } catch {
                    // 忽略解析错误的行
                }
            }
        }

        return fullContent;
    }

    // ── 公共请求参数构建 ────────────────────────────────────────────
    private buildRequestParams(model: { baseUrl: string; apiKey?: string; protocol?: string }) {
        const isOllama = model.protocol?.toLowerCase() === 'ollama';
        const baseUrl = model.baseUrl.replace(/\/$/, '');
        const endpoint = isOllama
            ? `${baseUrl}/v1/chat/completions`
            : `${baseUrl}/chat/completions`;
        const headers: Record<string, string> = { 'Content-Type': 'application/json' };
        if (model.apiKey) headers['Authorization'] = `Bearer ${model.apiKey}`;
        return { endpoint, headers };
    }
}
