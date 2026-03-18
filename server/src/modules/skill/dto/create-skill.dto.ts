import { IsString, IsOptional } from 'class-validator';
export class CreateSkillDto {
    @IsString() name: string;
    @IsString() @IsOptional() description?: string;
    @IsString() @IsOptional() category?: string;
    @IsString() @IsOptional() docUrl?: string;
    @IsString() @IsOptional() aiPrompt?: string;
}
