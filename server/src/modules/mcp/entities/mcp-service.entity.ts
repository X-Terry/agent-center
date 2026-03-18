import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn } from 'typeorm';

/**
 * RestAPI 参数定义
 */
export interface McpParam {
    key: string;
    required: boolean;
    description: string;
    defaultValue?: string;
}

/**
 * MCP 服务配置（单一服务原则：每个 MCP 对应一个原子能力）
 *
 * RestApi:    { baseUrl, path, method, headers, params }
 * SSE:        { url, headers }
 * StreamHTTP: { url, method, headers, bodyTemplate }
 */
export interface McpConfig {
    // RestApi 独有
    baseUrl?: string;
    path?: string;          // 如 /flow/query/customer
    method?: string;        // GET | POST | PUT | DELETE
    params?: McpParam[];    // Query 参数（GET）或 Body 字段（POST）
    // SSE / StreamHTTP 共用
    url?: string;
    bodyTemplate?: string;
    // 通用
    headers?: Record<string, string>;
}

@Entity('mcp_services')
export class McpService {
    @PrimaryGeneratedColumn('uuid')
    id: string;

    @Column({ length: 100 })
    name: string;

    @Column({ type: 'text', nullable: true })
    description: string;

    @Column({ length: 20, default: 'RestApi', comment: 'SSE | StreamHTTP | RestApi' })
    connectionType: string;

    /**
     * 类型化配置（单一端点/连接信息 JSON）
     * RestApi:    { baseUrl, path, method, headers, params }
     * SSE:        { url, headers }
     * StreamHTTP: { url, method, headers, bodyTemplate }
     */
    @Column({ type: 'json', nullable: true })
    config: McpConfig;

    @Column({ type: 'varchar', length: 500, nullable: true, comment: 'API Key（可选）' })
    apiKey: string;

    @Column({ type: 'varchar', length: 500, nullable: true, comment: '文档地址' })
    docUrl: string;

    @Column({ length: 20, default: 'online', comment: 'online | offline | error' })
    status: string;

    @CreateDateColumn()
    createdAt: Date;

    @UpdateDateColumn()
    updatedAt: Date;
}
