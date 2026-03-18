import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, OneToMany } from 'typeorm';

@Entity('users')
export class User {
    @PrimaryGeneratedColumn('uuid')
    id: string;

    @Column({ length: 50, unique: true })
    username: string;

    @Column({ length: 100, nullable: true })
    nickname: string;

    @Column({ length: 100, unique: true })
    email: string;

    @Column({ length: 255 })
    passwordHash: string;

    @Column({ type: 'varchar', length: 500, nullable: true })
    avatar: string;

    @Column({ length: 20, default: 'user', comment: 'user | admin' })
    role: string;

    @Column({ length: 20, default: 'active', comment: 'active | disabled' })
    status: string;

    @CreateDateColumn()
    createdAt: Date;

    @UpdateDateColumn()
    updatedAt: Date;
}
