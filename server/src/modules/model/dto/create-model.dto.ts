import { IsString, IsOptional, IsIn, IsInt, Min } from 'class-validator';
export class CreateModelDto {
    @IsString() name: string;
    @IsString() @IsOptional() modelId?: string;
    @IsString() @IsIn(['OpenAI', 'Ollama']) protocol: string;
    @IsString() baseUrl: string;
    @IsString() @IsOptional() apiKey?: string;
    @IsInt() @Min(1) @IsOptional() maxTokens?: number;
}
