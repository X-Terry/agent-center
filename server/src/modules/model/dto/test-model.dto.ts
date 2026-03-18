import { IsString, IsIn, IsOptional } from 'class-validator';

/** 测试模型连接请求 */
export class TestModelDto {
    @IsString() @IsIn(['OpenAI', 'Ollama']) protocol: string;
    @IsString() baseUrl: string;
    @IsString() @IsOptional() apiKey?: string;
    @IsString() @IsOptional() modelId?: string;
}
