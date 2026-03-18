import {
    Controller, Post, Get, Patch, Body, Headers, Param,
    UnauthorizedException, Res, ForbiddenException,
    UseInterceptors, UploadedFile, BadRequestException,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import { IsString, MinLength, IsEmail } from 'class-validator';
import type { Response } from 'express';
import type { Express } from 'express';
import { JwtService } from '@nestjs/jwt';
import { diskStorage } from 'multer';
import { extname, join } from 'path';
import { v4 as uuid } from 'uuid';
import { AuthService } from './auth.service';

class RegisterDto {
    @IsString() username: string;
    @IsEmail() email: string;
    @IsString() @MinLength(6) password: string;
    @IsString() confirmPassword: string;
    @IsString() emailCode: string;
}

class LoginDto {
    @IsString() username: string;
    @IsString() password: string;
    @IsString() captchaId: string;
    @IsString() captchaCode: string;
}

class SendEmailCodeDto {
    @IsEmail() email: string;
}

// multer 存储配置
const avatarStorage = diskStorage({
    destination: join(process.cwd(), 'uploads', 'avatar'),
    filename: (_req, file, cb) => {
        cb(null, `${uuid()}${extname(file.originalname)}`);
    },
});

@ApiTags('auth')
@Controller('auth')
export class AuthController {
    constructor(
        private readonly authService: AuthService,
        private readonly jwtService: JwtService,
    ) { }

    /** 解析 JWT → userId */
    private parseToken(auth: string): string {
        if (!auth?.startsWith('Bearer ')) throw new UnauthorizedException('未登录');
        try {
            const payload = this.jwtService.verify(auth.slice(7)) as any;
            return payload.sub;
        } catch {
            throw new UnauthorizedException('Token 无效或已过期');
        }
    }

    /** 获取图形验证码 SVG */
    @ApiOperation({ summary: '获取图形验证码' })
    @Get('captcha')
    getCaptcha(@Res() res: Response) {
        const { id, svg } = this.authService.generateCaptcha();
        res.setHeader('Content-Type', 'application/json');
        res.json({ id, svg });
    }

    /** 发送邮箱验证码 */
    @ApiOperation({ summary: '发送邮箱验证码' })
    @Post('send-email-code')
    async sendEmailCode(@Body() dto: SendEmailCodeDto) {
        await this.authService.sendEmailCode(dto.email);
        return { message: '验证码已发送，请查收邮件' };
    }

    /** 注册 */
    @ApiOperation({ summary: '注册' })
    @Post('register')
    register(@Body() dto: RegisterDto) {
        return this.authService.register(dto);
    }

    /** 登录 */
    @ApiOperation({ summary: '登录' })
    @Post('login')
    login(@Body() dto: LoginDto) {
        return this.authService.login(dto);
    }

    /** 获取当前用户信息 */
    @ApiOperation({ summary: '获取当前登录用户信息' })
    @Get('me')
    async getMe(@Headers('authorization') auth: string) {
        return this.authService.getMe(this.parseToken(auth));
    }

    /** 上传头像 */
    @ApiOperation({ summary: '上传头像（multipart/form-data，字段名 file）' })
    @Post('avatar')
    @UseInterceptors(FileInterceptor('file', {
        storage: avatarStorage,
        limits: { fileSize: 5 * 1024 * 1024 }, // 5MB
        fileFilter: (_req, file, cb) => {
            if (!file.mimetype.match(/\/(jpg|jpeg|png|webp|gif)$/)) {
                cb(new BadRequestException('仅支持 JPG/PNG/WEBP/GIF 格式'), false);
            } else {
                cb(null, true);
            }
        },
    }))
    async uploadAvatar(
        @Headers('authorization') auth: string,
        @UploadedFile() file: Express.Multer.File,
    ) {
        if (!file) throw new BadRequestException('请选择头像文件');
        const userId = this.parseToken(auth);
        const relativePath = `/uploads/avatar/${file.filename}`;
        return this.authService.updateAvatar(userId, relativePath);
    }

    /** 修改密码（需旧密码）*/
    @ApiOperation({ summary: '修改密码' })
    @Post('change-password')
    changePassword(
        @Headers('authorization') auth: string,
        @Body() dto: { oldPassword: string; newPassword: string; confirmPassword: string },
    ) {
        return this.authService.changePassword(this.parseToken(auth), dto);
    }

    /** 重置密码（邮箱验证码）*/
    @ApiOperation({ summary: '重置密码（邮箱验证码）' })
    @Post('reset-password')
    resetPassword(@Body() dto: {
        email: string; emailCode: string; newPassword: string; confirmPassword: string;
    }) {
        return this.authService.resetPassword(dto);
    }

    /** 用户列表（仅管理员）*/
    @ApiOperation({ summary: '用户列表（管理员）' })
    @Get('users')
    async listUsers(@Headers('authorization') auth: string) {
        const userId = this.parseToken(auth);
        const me = await this.authService.getMe(userId);
        if (me.role !== 'admin') throw new ForbiddenException('无权限');
        return this.authService.listUsers();
    }

    /** 修改用户角色（仅管理员）*/
    @ApiOperation({ summary: '修改用户角色（管理员）' })
    @Patch('users/:id/role')
    async updateUserRole(
        @Headers('authorization') auth: string,
        @Param('id') targetId: string,
        @Body() dto: { role: 'admin' | 'user' },
    ) {
        const operatorId = this.parseToken(auth);
        const me = await this.authService.getMe(operatorId);
        if (me.role !== 'admin') throw new ForbiddenException('无权限');
        return this.authService.updateUserRole(targetId, dto.role, operatorId);
    }

    /** 管理员重置用户密码 */
    @ApiOperation({ summary: '管理员重置用户密码' })
    @Patch('users/:id/password')
    async adminResetPassword(
        @Headers('authorization') auth: string,
        @Param('id') targetId: string,
        @Body() dto: { newPassword: string },
    ) {
        const operatorId = this.parseToken(auth);
        const me = await this.authService.getMe(operatorId);
        if (me.role !== 'admin') throw new ForbiddenException('无权限');
        return this.authService.adminResetPassword(targetId, dto.newPassword, operatorId);
    }
}
