import { NestFactory } from '@nestjs/core';
import { NestExpressApplication } from '@nestjs/platform-express';
import { ValidationPipe } from '@nestjs/common';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import { AppModule } from './app.module';
import { join } from 'path';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);

  // 静态资源服务：uploads 目录可通过 /uploads/* 访问
  app.useStaticAssets(join(process.cwd(), 'uploads'), { prefix: '/uploads' });

  // 全局前缀
  app.setGlobalPrefix('api');

  // 全局验证管道
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,      // 自动过滤 DTO 中未声明的字段
      transform: true,      // 自动类型转换
    }),
  );


  // CORS
  app.enableCors();

  // ── Swagger ─────────────────────────────────────────────────
  const config = new DocumentBuilder()
    .setTitle('Agent Center API')
    .setDescription('AI 智能体构建与交互平台 - 接口文档')
    .setVersion('1.0')
    .addTag('agents', '智能体管理')
    .addTag('skills', '技能管理')
    .addTag('mcp-services', 'MCP 服务管理')
    .addTag('models', '模型连接管理')
    .addTag('chat', '会话与消息')
    .addTag('auth', '认证')
    .build();

  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('api-docs', app, document, {
    swaggerOptions: {
      persistAuthorization: true,
      displayRequestDuration: true,
    },
    customSiteTitle: 'Agent Center API Docs',
  });
  // ────────────────────────────────────────────────────────────

  const port = process.env.PORT ?? 3001;
  await app.listen(port);
  console.log(`🚀 Server running on http://localhost:${port}`);
  console.log(`📖 Swagger UI:  http://localhost:${port}/api-docs`);
}
bootstrap();
