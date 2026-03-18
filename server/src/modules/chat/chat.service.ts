import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Message, MessageRole } from './entities/message.entity';
import { Conversation } from './entities/conversation.entity';
import { CreateMessageDto } from './dto/create-message.dto';
import { CreateConversationDto } from './dto/create-conversation.dto';
import { AgentAiService } from '../agent/agent-ai.service';
import type { ChatMessage } from '../agent/agent-ai.service';

@Injectable()
export class ChatService {
    constructor(
        @InjectRepository(Conversation) private readonly convRepo: Repository<Conversation>,
        @InjectRepository(Message) private readonly msgRepo: Repository<Message>,
        private readonly agentAi: AgentAiService,
    ) { }

    // ── 会话相关 ──────────────────────────────────────────────────

    createConversation(dto: CreateConversationDto, userId: string): Promise<Conversation> {
        return this.convRepo.save(this.convRepo.create({ ...dto, userId }));
    }

    findConversationsByAgent(agentId: string, userId: string): Promise<Conversation[]> {
        return this.convRepo.find({
            where: { agentId, userId },
            order: { updatedAt: 'DESC' },
        });
    }

    findConversationById(id: string): Promise<Conversation | null> {
        return this.convRepo.findOne({ where: { id } });
    }

    async deleteConversation(id: string): Promise<void> {
        await this.convRepo.delete(id);
    }

    // ── 消息相关 ──────────────────────────────────────────────────

    findMessagesByConversation(conversationId: string): Promise<Message[]> {
        return this.msgRepo.find({
            where: { conversationId },
            order: { createdAt: 'ASC' },
        });
    }

    createMessage(dto: CreateMessageDto): Promise<Message> {
        return this.msgRepo.save(this.msgRepo.create(dto));
    }

    async clearMessagesByConversation(conversationId: string): Promise<void> {
        await this.msgRepo.delete({ conversationId });
    }

    // ── AI 对话（含工具调用）─────────────────────────────────────

    /**
     * 发送用户消息，调用 AI 生成回复，存储并返回 AI 消息
     */
    async sendAiMessage(dto: { agentId: string; conversationId: string; content: string }): Promise<{ userMsg: Message; aiMsg: Message }> {
        // 1. 存储用户消息
        const userMsg = await this.msgRepo.save(this.msgRepo.create({
            conversationId: dto.conversationId,
            role: MessageRole.USER,
            content: dto.content,
        }));

        // 2. 加载历史消息构建上下文
        const history = await this.msgRepo.find({
            where: { conversationId: dto.conversationId },
            order: { createdAt: 'ASC' },
            take: 20, // 最多取最近 20 条
        });

        const historyMessages: ChatMessage[] = history
            .filter(m => m.role === 'user' || m.role === 'assistant')
            .map(m => ({
                role: (m.role === 'user' ? 'user' : 'assistant') as 'user' | 'assistant',
                content: m.content,
            }));

        // 3. 调用 AgentAiService (含 Tool Calling)
        const result = await this.agentAi.chat(dto.agentId, historyMessages, dto.content);

        // 4. 存储 AI 回复
        const aiMsg = await this.msgRepo.save(this.msgRepo.create({
            conversationId: dto.conversationId,
            role: MessageRole.ASSISTANT,
            content: result.content || '（AI 无回复）',
            metadata: result.toolCalls.length ? { toolCalls: result.toolCalls } : undefined,
        }));

        return { userMsg, aiMsg };
    }

    /**
     * 流式发送用户消息
     * - 先存用户消息
     * - 通过 chatStream 流式调用 AI，onChunk 回调推送 SSE chunk
     * - 完成后存 AI 消息入库
     * - 返回完整 AI 内容（供调用方写最终 SSE done 事件）
     */
    async sendAiMessageStream(
        dto: { agentId: string; conversationId: string; content: string },
        onChunk: (chunk: string) => void,
        onToolStart?: (toolName: string) => void,
    ): Promise<{ userMsgId: string; aiMsgId: string; content: string }> {
        // 1. 存储用户消息
        const userMsg = await this.msgRepo.save(this.msgRepo.create({
            conversationId: dto.conversationId,
            role: MessageRole.USER,
            content: dto.content,
        }));

        // 2. 加载历史消息
        const history = await this.msgRepo.find({
            where: { conversationId: dto.conversationId },
            order: { createdAt: 'ASC' },
            take: 20,
        });

        const historyMessages: ChatMessage[] = history
            .filter(m => m.role === 'user' || m.role === 'assistant')
            .map(m => ({
                role: (m.role === 'user' ? 'user' : 'assistant') as 'user' | 'assistant',
                content: m.content,
            }));

        // 3. 流式调用 AI
        const result = await this.agentAi.chatStream(
            dto.agentId,
            historyMessages,
            dto.content,
            onChunk,
            onToolStart,
        );

        // 4. 存储 AI 消息
        const aiMsg = await this.msgRepo.save(this.msgRepo.create({
            conversationId: dto.conversationId,
            role: MessageRole.ASSISTANT,
            content: result.content || '（AI 无回复）',
            metadata: result.toolCalls.length ? { toolCalls: result.toolCalls } : undefined,
        }));

        return { userMsgId: userMsg.id, aiMsgId: aiMsg.id, content: result.content };
    }
}
