# ============================================================
# AI Agent Center - 多阶段 Docker 构建
# 最终镜像：Nginx（前端静态 + API 反代）+ NestJS（后端 API）
# ============================================================

# ────────────────────────────────────────────────────────────
# Stage 1: 构建前端 (Vue 3 + Vite)
# ────────────────────────────────────────────────────────────
FROM docker.m.daocloud.io/node:22-alpine AS frontend-builder

# npm 使用淘宝镜像
RUN npm config set registry https://registry.npmmirror.com

WORKDIR /build/ui

# 先复制 package 文件，利用 Docker 层缓存
COPY ui/package*.json ./
RUN npm ci --legacy-peer-deps

# 复制源码并构建
COPY ui/ ./
RUN npm run build-only

# ────────────────────────────────────────────────────────────
# Stage 2: 构建后端 (NestJS)
# ────────────────────────────────────────────────────────────
FROM docker.m.daocloud.io/node:22-alpine AS backend-builder

# apk 使用阿里云镜像，并安装原生编译工具（bcryptjs / svg-captcha 等需要）
RUN sed -i 's/dl-cdn.alpinelinux.org/mirrors.aliyun.com/g' /etc/apk/repositories \
    && apk add --no-cache python3 make g++

RUN npm config set registry https://registry.npmmirror.com

WORKDIR /build/server

COPY server/package*.json ./
RUN npm ci --legacy-peer-deps

COPY server/ ./
RUN npm run build

# ────────────────────────────────────────────────────────────
# Stage 3: 生产镜像
# 使用 Nginx 托管前端，并反代 /api → NestJS
# ────────────────────────────────────────────────────────────
FROM docker.m.daocloud.io/node:22-alpine AS production

# apk 使用阿里云镜像，安装 Nginx 和 Supervisor
RUN sed -i 's/dl-cdn.alpinelinux.org/mirrors.aliyun.com/g' /etc/apk/repositories \
    && apk add --no-cache nginx supervisor

# npm 使用淘宝镜像
RUN npm config set registry https://registry.npmmirror.com

# ── 前端静态资源 ──────────────────────────────────────────────
COPY --from=frontend-builder /build/ui/dist /usr/share/nginx/html

# ── 后端 Node 应用 ────────────────────────────────────────────
WORKDIR /app
COPY --from=backend-builder /build/server/dist ./dist
COPY --from=backend-builder /build/server/package*.json ./
# 仅安装生产依赖
RUN npm ci --omit=dev --legacy-peer-deps

# ── Nginx 配置 ────────────────────────────────────────────────
COPY nginx.conf /etc/nginx/nginx.conf

# ── Supervisor 配置（管理 nginx + node 两个进程）───────────────
COPY supervisord.conf /etc/supervisord.conf

# 创建 uploads 持久化目录
RUN mkdir -p /app/uploads && chmod 777 /app/uploads

# 暴露端口（Nginx 对外）
EXPOSE 80

# 启动 supervisor
CMD ["/usr/bin/supervisord", "-c", "/etc/supervisord.conf"]
