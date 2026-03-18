# AI Agent Center

AI 智能体通用与交互平台

## 技术栈

| 层级 | 技术 |
|------|------|
| 前端 | Vue 3 + TypeScript + Vite + Tailwind CSS 4 + Pinia |
| 后端 | NestJS + TypeORM + MySQL |
| 图标 | Lucide Icons |
| 部署 | Docker（Nginx + NestJS 合并镜像）|

## 项目结构

```
Agent-Center/
├── docs/              # 产品文档（PRD、概念设计、建表 SQL）
├── prototype/         # React 原型（仅供参考）
├── ui/                # Vue 3 前端
├── server/            # NestJS 后端
├── Dockerfile         # 多阶段构建，合并前后端为单镜像
├── docker-compose.yml # 生产部署编排
├── nginx.conf         # Nginx 配置（托管前端 + 反代 API）
├── supervisord.conf   # 进程管理（nginx + nestjs）
├── .env.example       # 环境变量模板
└── README.md
```

---

## 🐳 Docker 部署（推荐）

### 1. 配置环境变量

```bash
cp .env.example .env
# 编辑 .env，填写数据库密码、JWT Secret、邮件配置
```

### 2. 初始化数据库

首次部署前，在 MySQL 中执行 `docs/init.sql` 完整建表：

```bash
mysql -h <DB_HOST> -u <DB_USER> -p < docs/init.sql
```

### 3. 构建并启动

```bash
# 构建镜像并启动（生产模式）
docker-compose up -d --build

# 查看日志
docker-compose logs -f
```

启动后访问：**http://服务器IP:19000**

> `Swagger API 文档`：http://服务器IP:19000/api-docs

### 4. 停止 / 更新

```bash
# 停止
docker-compose down

# 更新：重新构建后启动
docker-compose up -d --build
```

---

## 💻 本地开发

### 前端

```bash
cd ui
npm install
npm run dev     # http://localhost:3000
```

### 后端

```bash
cd server
cp .env.example .env   # 填写数据库 / 邮件配置
npm install
npm run start:dev      # http://localhost:3001
```

### 数据库

开发环境下 TypeORM `synchronize: true` 自动同步表结构。
首次使用请先创建数据库：

```sql
CREATE DATABASE agent_center CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

---

## 📦 端口说明

| 环境 | 地址 | 说明 |
|------|------|------|
| 生产（Docker） | `:19000` | Nginx，前端 + API 反代 |
| 开发-前端 | `:3000` | Vite dev server |
| 开发-后端 | `:3001` | NestJS dev server |

---
## ☕ 打赏支持

如果这个项目对你有帮助，欢迎请作者喝杯咖啡，你的支持是持续开源的最大动力！

<p align="center">
  <img src="docs/donate.png" alt="打赏二维码" width="260" />
  <br/>
  <sub>微信扫码打赏 · A 软件开发-码农·安稳</sub>
</p>