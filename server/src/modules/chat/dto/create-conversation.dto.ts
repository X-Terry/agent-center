import { IsString, IsOptional } from 'class-validator';

export class CreateConversationDto {
    @IsString()
    agentId: string;

    @IsString()
    @IsOptional()
    userId?: string;

    @IsString()
    @IsOptional()
    title?: string;
}
