import { UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';

/**
 * 从 Authorization 头解析当前登录用户 ID
 * @param auth  请求头 Authorization 值，格式 "Bearer <token>"
 * @param jwtService NestJS JwtService 实例
 * @returns userId (JWT sub)
 */
export function parseUserId(auth: string, jwtService: JwtService): string {
    if (!auth?.startsWith('Bearer ')) throw new UnauthorizedException('未登录');
    try {
        const payload = jwtService.verify(auth.slice(7)) as any;
        return payload.sub as string;
    } catch {
        throw new UnauthorizedException('Token 无效或已过期');
    }
}
