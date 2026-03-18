import { IsString, IsOptional, IsArray } from 'class-validator';

/** AI 发送消息 DTO */
export class SendAiMessageDto {
    @IsString() conversationId: string;
    @IsString() agentId: string;
    @IsString() content: string;
    @IsArray() @IsOptional() history?: Array<{ role: string; content: string }>;
}
