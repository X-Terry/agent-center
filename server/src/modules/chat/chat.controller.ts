import { Controller, Get, Post, Delete, Param, Body, Res, HttpCode, Headers } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiParam } from '@nestjs/swagger';
import { IsString } from 'class-validator';
import type { Response } from 'express';
import { JwtService } from '@nestjs/jwt';
import { ChatService } from './chat.service';
import { CreateMessageDto } from './dto/create-message.dto';
import { CreateConversationDto } from './dto/create-conversation.dto';
import { parseUserId } from '../../common/jwt-parser';

class SendAiDto {
    @IsString() agentId: string;
    @IsString() conversationId: string;
    @IsString() content: string;
}

@ApiTags('chat')
@Controller()
export class ChatController {
    constructor(
        private readonly service: ChatService,
        private readonly jwtService: JwtService,
    ) { }

    // ── 会话接口 ──────────────────────────────────────────────────

    @ApiOperation({ summary: '创建会话（绑定当前登录用户）' })
    @Post('conversations')
    createConversation(@Headers('authorization') auth: string, @Body() dto: CreateConversationDto) {
        const userId = parseUserId(auth, this.jwtService);
        return this.service.createConversation(dto, userId);
    }

    @ApiOperation({ summary: '获取智能体下当前用户的所有会话' })
    @ApiParam({ name: 'agentId', description: '智能体 UUID' })
    @Get('conversations/by-agent/:agentId')
    findConversationsByAgent(
        @Headers('authorization') auth: string,
        @Param('agentId') agentId: string,
    ) {
        const userId = parseUserId(auth, this.jwtService);
        return this.service.findConversationsByAgent(agentId, userId);
    }

    @ApiOperation({ summary: '删除会话（及其所有消息）' })
    @ApiParam({ name: 'id', description: '会话 UUID' })
    @Delete('conversations/:id')
    deleteConversation(@Param('id') id: string) {
        return this.service.deleteConversation(id);
    }

    // ── 消息接口 ──────────────────────────────────────────────────

    @ApiOperation({ summary: '获取会话下的所有消息' })
    @ApiParam({ name: 'conversationId', description: '会话 UUID' })
    @Get('messages/:conversationId')
    findMessages(@Param('conversationId') conversationId: string) {
        return this.service.findMessagesByConversation(conversationId);
    }

    @ApiOperation({ summary: '发送消息（纯存储）' })
    @Post('messages')
    createMessage(@Body() dto: CreateMessageDto) {
        return this.service.createMessage(dto);
    }

    @ApiOperation({ summary: '清空会话消息' })
    @ApiParam({ name: 'conversationId', description: '会话 UUID' })
    @Delete('messages/:conversationId')
    clearMessages(@Param('conversationId') conversationId: string) {
        return this.service.clearMessagesByConversation(conversationId);
    }

    /** 非流式 AI 对话（兼容保留） */
    @ApiOperation({ summary: 'AI 对话（非流式）' })
    @Post('messages/send-ai')
    sendAiMessage(@Body() dto: SendAiDto) {
        return this.service.sendAiMessage(dto);
    }

    /**
     * 流式 AI 对话 —— SSE (text/event-stream)
     * 事件格式：
     *   data: {"type":"chunk","content":"..."}
     *   data: {"type":"tool","name":"tool_name"}
     *   data: {"type":"done","userMsgId":"...","aiMsgId":"..."}
     *   data: {"type":"error","message":"..."}
     */
    @ApiOperation({ summary: 'AI 流式对话（SSE）' })
    @Post('messages/send-ai-stream')
    @HttpCode(200)
    async sendAiMessageStream(@Body() dto: SendAiDto, @Res() res: Response) {
        res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
        res.setHeader('Cache-Control', 'no-cache');
        res.setHeader('Connection', 'keep-alive');
        res.setHeader('X-Accel-Buffering', 'no');
        res.flushHeaders();

        const send = (data: object) => {
            res.write(`data: ${JSON.stringify(data)}\n\n`);
        };

        try {
            const result = await this.service.sendAiMessageStream(
                dto,
                (chunk) => send({ type: 'chunk', content: chunk }),
                (toolName) => send({ type: 'tool', name: toolName }),
            );
            send({ type: 'done', userMsgId: result.userMsgId, aiMsgId: result.aiMsgId });
        } catch (err: any) {
            send({ type: 'error', message: err?.message ?? '未知错误' });
        } finally {
            res.end();
        }
    }
}
