import {
    Entity, PrimaryGeneratedColumn, Column,
    CreateDateColumn, UpdateDateColumn,
    ManyToOne, JoinColumn, OneToMany,
} from 'typeorm';
import { Agent } from '../../agent/entities/agent.entity';
import { User } from '../../auth/entities/user.entity';

@Entity('conversations')
export class Conversation {
    @PrimaryGeneratedColumn('uuid')
    id: string;

    @Column({ length: 200, default: '新对话', comment: '会话标题' })
    title: string;

    // ── 关联智能体 ───────────────────────────────────────────────
    @ManyToOne(() => Agent, { nullable: false, onDelete: 'CASCADE' })
    @JoinColumn({ name: 'agent_id' })
    agent: Agent;

    @Column({ name: 'agent_id', type: 'varchar', length: 36 })
    agentId: string;

    // ── 关联用户 ─────────────────────────────────────────────────
    @ManyToOne(() => User, { nullable: true })
    @JoinColumn({ name: 'user_id' })
    user: User;

    @Column({ name: 'user_id', type: 'varchar', length: 36, nullable: true })
    userId: string;

    @CreateDateColumn()
    createdAt: Date;

    @UpdateDateColumn()
    updatedAt: Date;
}
