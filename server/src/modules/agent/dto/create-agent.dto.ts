import { IsString, IsOptional, IsIn } from 'class-validator';

export class CreateAgentDto {
    @IsString()
    name: string;

    @IsString()
    @IsOptional()
    description?: string;

    @IsString()
    @IsIn(['business', 'finance', 'financial'])
    domain: string;

    @IsString()
    @IsOptional()
    instructions?: string;

    @IsString()
    @IsOptional()
    icon?: string;

    @IsString()
    @IsOptional()
    externalUrl?: string;

    @IsOptional()
    skillIds?: string[];

    @IsOptional()
    mcpServiceIds?: string[];

    @IsString()
    @IsOptional()
    modelConnectionId?: string;
}
