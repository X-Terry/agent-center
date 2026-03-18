import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn } from 'typeorm';

@Entity('model_connections')
export class ModelConnection {
    @PrimaryGeneratedColumn('uuid')
    id: string;

    @Column({ length: 100 })
    name: string;

    @Column({ length: 50, comment: '模型标识，如 gpt-4o / qwen2.5 / llama3' })
    modelId: string;

    @Column({ length: 20, default: 'OpenAI', comment: 'OpenAI | vLLM | Ollama' })
    protocol: string;

    @Column({ type: 'varchar', length: 500, comment: '服务 BaseURL' })
    baseUrl: string;

    @Column({ type: 'varchar', length: 500, nullable: true, comment: 'API Key' })
    apiKey: string;

    @Column({ type: 'int', nullable: true, comment: '最大上下文 Token 数' })
    maxTokens: number;

    @Column({ length: 20, default: 'active', comment: 'active | disabled' })
    status: string;

    @CreateDateColumn()
    createdAt: Date;

    @UpdateDateColumn()
    updatedAt: Date;
}
