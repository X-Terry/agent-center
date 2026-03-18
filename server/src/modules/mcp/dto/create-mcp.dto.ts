import { IsString, IsOptional, IsIn, IsObject } from 'class-validator';
import type { McpConfig } from '../entities/mcp-service.entity';

export class CreateMcpDto {
    @IsString() name: string;
    @IsString() @IsIn(['SSE', 'StreamHTTP', 'RestApi']) connectionType: string;
    @IsString() @IsOptional() description?: string;
    @IsString() @IsOptional() apiKey?: string;
    @IsString() @IsOptional() docUrl?: string;
    @IsObject() @IsOptional() config?: McpConfig;
}
