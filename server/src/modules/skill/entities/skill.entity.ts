import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, ManyToOne, JoinColumn } from 'typeorm';
import { User } from '../../auth/entities/user.entity';

@Entity('skills')
export class Skill {
    @PrimaryGeneratedColumn('uuid')
    id: string;

    @Column({ length: 100 })
    name: string;

    @Column({ type: 'text', nullable: true })
    description: string;

    @Column({ length: 50, default: '数据处理', comment: '技能分类' })
    category: string;

    @Column({ type: 'varchar', length: 500, nullable: true, comment: '文档地址' })
    docUrl: string;

    @Column({ type: 'text', nullable: true, comment: '面向 AI 的执行指令（Markdown）' })
    aiPrompt: string;

    @Column({ length: 20, default: 'active', comment: 'active | disabled' })
    status: string;

    // ── 关联创建者 ──────────────────────────────────────────────
    @Column({ name: 'creator_id', type: 'varchar', length: 36, nullable: true, comment: '创建者用户ID' })
    creatorId: string;

    @ManyToOne(() => User, { nullable: true })
    @JoinColumn({ name: 'creator_id' })
    creator: User;

    @CreateDateColumn()
    createdAt: Date;

    @UpdateDateColumn()
    updatedAt: Date;
}

