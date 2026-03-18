import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { McpService } from './entities/mcp-service.entity';
import { McpController } from './mcp.controller';
import { McpServiceService } from './mcp.service';
import { McpExecutorService } from './mcp-executor.service';

@Module({
    imports: [TypeOrmModule.forFeature([McpService])],
    controllers: [McpController],
    providers: [McpServiceService, McpExecutorService],
    exports: [McpServiceService, McpExecutorService],
})
export class McpModule { }
