import {
    Entity, PrimaryGeneratedColumn, Column,
    CreateDateColumn, UpdateDateColumn,
    ManyToMany, JoinTable, ManyToOne, JoinColumn,
} from 'typeorm';
import { Skill } from '../../skill/entities/skill.entity';
import { McpService } from '../../mcp/entities/mcp-service.entity';
import { ModelConnection } from '../../model/entities/model-connection.entity';
import { User } from '../../auth/entities/user.entity';

@Entity('agents')
export class Agent {
    @PrimaryGeneratedColumn('uuid')
    id: string;

    @Column({ length: 100 })
    name: string;

    @Column({ type: 'text', nullable: true, comment: '智能体简介' })
    description: string;

    @Column({ length: 50, default: 'business', comment: '所属领域' })
    domain: string;

    @Column({ type: 'text', nullable: true, comment: '系统指令（System Prompt）' })
    instructions: string;

    @Column({ length: 50, default: 'Bot', comment: '图标名称（Lucide icon）' })
    icon: string;

    @Column({ type: 'varchar', length: 500, nullable: true, comment: '自定义头像图片 URL' })
    avatarUrl: string;

    @Column({ type: 'varchar', length: 500, nullable: true, comment: '外部访问链接' })
    externalUrl: string;

    @Column({ default: false, comment: '是否在智能体广场公开展示' })
    isPublic: boolean;

    @Column({ length: 20, default: 'active', comment: 'active | archived' })
    status: string;

    // ── 关联创建者 ──────────────────────────────────────────────
    @ManyToOne(() => User, { nullable: true })
    @JoinColumn({ name: 'creator_id' })
    creator: User;

    // ── 关联技能（N:N） ──────────────────────────────────────────
    @ManyToMany(() => Skill, { eager: true })
    @JoinTable({
        name: 'agent_skills',
        joinColumn: { name: 'agent_id', referencedColumnName: 'id' },
        inverseJoinColumn: { name: 'skill_id', referencedColumnName: 'id' },
    })
    skills: Skill[];

    // ── 关联 MCP 服务（N:N） ──────────────────────────────────────
    @ManyToMany(() => McpService, { eager: true })
    @JoinTable({
        name: 'agent_mcp_services',
        joinColumn: { name: 'agent_id', referencedColumnName: 'id' },
        inverseJoinColumn: { name: 'mcp_service_id', referencedColumnName: 'id' },
    })
    mcpServices: McpService[];

    // ── 关联模型连接（N:1） ───────────────────────────────────────
    @ManyToOne(() => ModelConnection, { nullable: true, eager: true })
    @JoinColumn({ name: 'model_connection_id' })
    modelConnection: ModelConnection;

    @CreateDateColumn()
    createdAt: Date;

    @UpdateDateColumn()
    updatedAt: Date;
}
