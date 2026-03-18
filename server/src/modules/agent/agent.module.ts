import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Agent } from './entities/agent.entity';
import { AgentController } from './agent.controller';
import { AgentService } from './agent.service';
import { AgentAiService } from './agent-ai.service';
import { McpModule } from '../mcp/mcp.module';
import { Skill } from '../skill/entities/skill.entity';
import { McpService } from '../mcp/entities/mcp-service.entity';
import { AuthModule } from '../auth/auth.module';

@Module({
    imports: [
        TypeOrmModule.forFeature([Agent, Skill, McpService]),
        McpModule,  // 提供 McpExecutorService
        AuthModule, // 提供 JwtService 用于 token 解析
    ],
    controllers: [AgentController],
    providers: [AgentService, AgentAiService],
    exports: [AgentService, AgentAiService],
})
export class AgentModule { }
