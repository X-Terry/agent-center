import {
    Injectable, ConflictException, UnauthorizedException,
    BadRequestException, NotFoundException, Logger,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import * as svgCaptcha from 'svg-captcha';
import { v4 as uuid } from 'uuid';
import { User } from './entities/user.entity';
import { MailService } from './mail.service';

// ── 内存验证码存储 ─────────────────────────────────────────────
interface CodeEntry { code: string; expireAt: number }
const captchaStore = new Map<string, CodeEntry>(); // captchaId → { text, expireAt }
const emailCodeStore = new Map<string, CodeEntry>(); // email → { code, expireAt }
const CAPTCHA_TTL = 5 * 60 * 1000;   // 5 分钟
const EMAIL_TTL = 5 * 60 * 1000;     // 5 分钟

@Injectable()
export class AuthService {
    private readonly logger = new Logger(AuthService.name);

    constructor(
        @InjectRepository(User) private readonly userRepo: Repository<User>,
        private readonly jwtService: JwtService,
        private readonly mailService: MailService,
    ) { }

    // ── 图形验证码生成 ────────────────────────────────────────────
    generateCaptcha(): { id: string; svg: string } {
        const captcha = svgCaptcha.create({
            size: 4,
            noise: 1,            // 减少噪点，更易辨认
            color: true,
            background: '#eee8f4', // 莫兰迪薰衣草浅色背景
            width: 120,
            height: 40,
            fontSize: 42,
        });
        const id = uuid();
        captchaStore.set(id, { code: captcha.text.toLowerCase(), expireAt: Date.now() + CAPTCHA_TTL });
        // 清理过期
        for (const [k, v] of captchaStore) {
            if (v.expireAt < Date.now()) captchaStore.delete(k);
        }
        return { id, svg: captcha.data };
    }

    private verifyCaptcha(id: string, input: string): void {
        const entry = captchaStore.get(id);
        if (!entry || entry.expireAt < Date.now()) throw new BadRequestException('验证码已过期，请刷新');
        if (entry.code !== input.toLowerCase()) throw new BadRequestException('图形验证码错误');
        captchaStore.delete(id);
    }

    // ── 邮箱验证码 ────────────────────────────────────────────────
    async sendEmailCode(email: string): Promise<void> {
        // 60s 内禁止重发
        const existing = emailCodeStore.get(email);
        if (existing && existing.expireAt - EMAIL_TTL + 60_000 > Date.now()) {
            throw new BadRequestException('60 秒内不能重复发送验证码');
        }

        const code = Math.random().toString().slice(2, 8); // 6 位数字
        emailCodeStore.set(email, { code, expireAt: Date.now() + EMAIL_TTL });

        const ok = await this.mailService.sendVerifyCode(email, code);
        if (!ok) throw new BadRequestException('邮件发送失败，请检查邮件配置或稍后重试');
    }

    private verifyEmailCode(email: string, input: string): void {
        const entry = emailCodeStore.get(email);
        if (!entry || entry.expireAt < Date.now()) throw new BadRequestException('邮箱验证码已过期');
        if (entry.code !== input) throw new BadRequestException('邮箱验证码错误');
        emailCodeStore.delete(email);
    }

    // ── 注册 ──────────────────────────────────────────────────────
    async register(dto: {
        username: string;
        email: string;
        password: string;
        confirmPassword: string;
        emailCode: string;
    }): Promise<{ message: string }> {
        if (dto.password !== dto.confirmPassword) throw new BadRequestException('两次密码不一致');

        // 校验邮箱验证码
        this.verifyEmailCode(dto.email, dto.emailCode);

        // 检查重复
        const exists = await this.userRepo.findOne({
            where: [{ username: dto.username }, { email: dto.email }],
        });
        if (exists) {
            throw new ConflictException(
                exists.username === dto.username ? '用户名已存在' : '邮箱已被注册',
            );
        }

        const passwordHash = await bcrypt.hash(dto.password, 10);
        await this.userRepo.save(this.userRepo.create({
            username: dto.username,
            email: dto.email,
            passwordHash,
            nickname: dto.username,
        }));

        return { message: '注册成功，请登录' };
    }

    // ── 登录 ──────────────────────────────────────────────────────
    async login(dto: {
        username: string;
        password: string;
        captchaId: string;
        captchaCode: string;
    }): Promise<{ token: string; user: Partial<User> }> {
        this.verifyCaptcha(dto.captchaId, dto.captchaCode);

        const user = await this.userRepo.findOne({ where: { username: dto.username } });
        if (!user) throw new UnauthorizedException('用户名或密码错误');
        if (user.status === 'disabled') throw new UnauthorizedException('账号已被禁用');

        const valid = await bcrypt.compare(dto.password, user.passwordHash);
        if (!valid) throw new UnauthorizedException('用户名或密码错误');

        const payload = { sub: user.id, username: user.username, role: user.role };
        const token = this.jwtService.sign(payload);

        return {
            token,
            user: {
                id: user.id,
                username: user.username,
                nickname: user.nickname,
                email: user.email,
                role: user.role,
                avatar: user.avatar,
            },
        };
    }

    // ── 获取用户信息（JWT 验证后） ──────────────────────────────────
    async getMe(userId: string): Promise<Partial<User>> {
        const user = await this.userRepo.findOne({ where: { id: userId } });
        if (!user) throw new NotFoundException('用户不存在');
        return {
            id: user.id, username: user.username, nickname: user.nickname,
            email: user.email, role: user.role, avatar: user.avatar,
        };
    }

    async findByUsername(username: string): Promise<User | null> {
        return this.userRepo.findOne({ where: { username } });
    }

    // ── 更新头像 ──────────────────────────────────────────────────
    async updateAvatar(userId: string, relativePath: string): Promise<{ avatar: string }> {
        await this.userRepo.update(userId, { avatar: relativePath });
        return { avatar: relativePath };
    }

    // ── 修改密码（需要旧密码）────────────────────────────────────────
    async changePassword(userId: string, dto: {
        oldPassword: string;
        newPassword: string;
        confirmPassword: string;
    }): Promise<{ message: string }> {
        if (dto.newPassword !== dto.confirmPassword) throw new BadRequestException('两次密码不一致');
        if (dto.newPassword.length < 6) throw new BadRequestException('新密码至少 6 位');
        const user = await this.userRepo.findOne({ where: { id: userId } });
        if (!user) throw new NotFoundException('用户不存在');
        const valid = await bcrypt.compare(dto.oldPassword, user.passwordHash);
        if (!valid) throw new BadRequestException('旧密码错误');
        await this.userRepo.update(userId, { passwordHash: await bcrypt.hash(dto.newPassword, 10) });
        return { message: '密码修改成功' };
    }

    // ── 重置密码（邮箱验证码）────────────────────────────────────────
    async resetPassword(dto: {
        email: string;
        emailCode: string;
        newPassword: string;
        confirmPassword: string;
    }): Promise<{ message: string }> {
        if (dto.newPassword !== dto.confirmPassword) throw new BadRequestException('两次密码不一致');
        if (dto.newPassword.length < 6) throw new BadRequestException('新密码至少 6 位');
        this.verifyEmailCode(dto.email, dto.emailCode);
        const user = await this.userRepo.findOne({ where: { email: dto.email } });
        if (!user) throw new NotFoundException('该邮箱未注册');
        await this.userRepo.update(user.id, { passwordHash: await bcrypt.hash(dto.newPassword, 10) });
        return { message: '密码重置成功，请重新登录' };
    }

    // ── 用户列表（仅管理员）───────────────────────────────────────
    async listUsers(): Promise<Partial<User>[]> {
        const users = await this.userRepo.find({ order: { createdAt: 'DESC' } });
        return users.map(u => ({
            id: u.id, username: u.username, nickname: u.nickname,
            email: u.email, role: u.role, status: u.status,
            avatar: u.avatar, createdAt: u.createdAt,
        }));
    }

    // ── 修改角色（仅管理员）──────────────────────────────────────
    async updateUserRole(targetId: string, role: 'admin' | 'user', operatorId: string): Promise<{ message: string }> {
        if (targetId === operatorId) throw new BadRequestException('不能修改自己的角色');
        const user = await this.userRepo.findOne({ where: { id: targetId } });
        if (!user) throw new NotFoundException('用户不存在');
        await this.userRepo.update(targetId, { role });
        return { message: `已将用户 ${user.username} 设置为 ${role}` };
    }

    // ── 管理员直接重置他人密码 ────────────────────────────────
    async adminResetPassword(targetId: string, newPassword: string, operatorId: string): Promise<{ message: string }> {
        if (newPassword.length < 6) throw new BadRequestException('密码至少 6 位');
        const user = await this.userRepo.findOne({ where: { id: targetId } });
        if (!user) throw new NotFoundException('用户不存在');
        await this.userRepo.update(targetId, { passwordHash: await bcrypt.hash(newPassword, 10) });
        return { message: `已重置用户 ${user.username} 的密码` };
    }
}
