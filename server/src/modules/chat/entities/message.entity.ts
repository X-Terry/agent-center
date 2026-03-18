import {
    Entity, PrimaryGeneratedColumn, Column,
    CreateDateColumn, ManyToOne, JoinColumn,
} from 'typeorm';
import { Conversation } from './conversation.entity';

export enum MessageRole {
    USER = 'user',
    ASSISTANT = 'assistant',
    SYSTEM = 'system',
}

@Entity('messages')
export class Message {
    @PrimaryGeneratedColumn('uuid')
    id: string;

    // ── 关联会话 ─────────────────────────────────────────────────
    @ManyToOne(() => Conversation, { nullable: false, onDelete: 'CASCADE' })
    @JoinColumn({ name: 'conversation_id' })
    conversation: Conversation;

    @Column({ name: 'conversation_id', type: 'varchar', length: 36 })
    conversationId: string;

    @Column({ type: 'enum', enum: MessageRole, default: MessageRole.USER, comment: '消息角色' })
    role: MessageRole;

    @Column({ type: 'longtext', comment: '消息正文（支持 Markdown）' })
    content: string;

    @Column({ type: 'json', nullable: true, comment: '附加元数据（Token 用量、模型信息等）' })
    metadata: Record<string, unknown>;

    @CreateDateColumn()
    createdAt: Date;
}
