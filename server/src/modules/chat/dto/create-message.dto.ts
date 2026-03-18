import { IsString, IsOptional, IsEnum, IsObject } from 'class-validator';
import { MessageRole } from '../entities/message.entity';

export class CreateMessageDto {
    @IsString()
    conversationId: string;

    @IsEnum(MessageRole)
    role: MessageRole;

    @IsString()
    content: string;

    @IsOptional()
    @IsObject()
    metadata?: Record<string, unknown>;
}
