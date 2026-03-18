import { Injectable, Logger } from '@nestjs/common';
import * as nodemailer from 'nodemailer';

@Injectable()
export class MailService {
    private readonly logger = new Logger(MailService.name);

    /**
     * 按需创建 Transporter（每次从环境变量读取，支持热更新配置）
     */
    private createTransporter() {
        const host = process.env.MAIL_HOST || 'smtp.163.com';
        const port = parseInt(process.env.MAIL_PORT || '465', 10);
        const secure = process.env.MAIL_SECURE !== 'false'; // 默认 true
        const user = process.env.MAIL_USER || '';
        const pass = process.env.MAIL_PASS || '';

        return nodemailer.createTransport({
            host,
            port,
            secure,
            auth: { user, pass },
            // Gmail 需要额外设置
            ...(host.includes('gmail') ? { tls: { rejectUnauthorized: false } } : {}),
        });
    }

    /**
     * 发送邮件
     */
    async sendMail(to: string, subject: string, html: string): Promise<boolean> {
        const from = process.env.MAIL_FROM || process.env.MAIL_USER || 'Agent Center';
        try {
            const transporter = this.createTransporter();
            await transporter.sendMail({ from, to, subject, html });
            this.logger.log(`[Mail] 发送成功 → ${to}`);
            return true;
        } catch (err: any) {
            this.logger.error(`[Mail] 发送失败 → ${to}: ${err?.message}`);
            return false;
        }
    }

    /**
     * 发送邮箱验证码
     */
    async sendVerifyCode(to: string, code: string): Promise<boolean> {
        const html = `
        <div style="font-family:Arial,sans-serif;max-width:480px;margin:0 auto;background:#0A0F1E;color:#fff;border-radius:16px;overflow:hidden;">
          <div style="background:linear-gradient(135deg,#6366F1,#8B5CF6);padding:28px 32px;">
            <h1 style="margin:0;font-size:22px;color:#fff;">Agent Center</h1>
            <p style="margin:4px 0 0;color:rgba(255,255,255,0.7);font-size:13px;">智能体中心</p>
          </div>
          <div style="padding:32px;">
            <p style="color:rgba(255,255,255,0.8);margin:0 0 24px;">您正在注册 Agent Center 账号，本次验证码为：</p>
            <div style="background:#1E2A45;border-radius:12px;padding:20px;text-align:center;">
              <span style="font-size:40px;font-weight:900;letter-spacing:12px;color:#818CF8;font-family:monospace;">${code}</span>
            </div>
            <p style="color:rgba(255,255,255,0.45);font-size:12px;margin:20px 0 0;">验证码有效期 <strong style="color:#F59E0B;">5 分钟</strong>，请勿泄露给他人。</p>
          </div>
        </div>`;
        return this.sendMail(to, 'Agent Center 邮箱验证码', html);
    }
}
