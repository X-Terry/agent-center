# 概念设计文档 - AI Agent Center

## 1. 系统架构

本平台采用前后端分离的 Monorepo 架构，前端负责用户交互与展示，后端统一管理业务逻辑、数据存储和外部服务调用。

```
┌─────────────────────────────────────────────────────────┐
│                      用户浏览器                          │
│           Vue 3 + Vite + Tailwind CSS v4               │
│           Pinia 状态管理 / Axios HTTP                   │
├─────────────────────────────────────────────────────────┤
│              HTTP REST API  /  SSE 流式对话              │
├─────────────────────────────────────────────────────────┤
│                   NestJS 后端服务                        │
│  ┌──────────┬──────────┬───────────┬──────────────┐    │
│  │ Auth API │ Agent API│ Skill API │ Chat/MCP API │    │
│  └────┬─────┴────┬─────┴─────┬─────┴──────┬───────┘    │
│       │          │           │            │             │
│  ┌────▼──────────▼───────────▼──┐  ┌──────▼──────────┐ │
│  │     MySQL 数据库 (TypeORM)    │  │   LLM 模型节点  │ │
│  │  9 张表，数据按用户隔离       │  │ OpenAI/vLLM/    │ │
│  └──────────────────────────────┘  │    Ollama       │ │
│                                    └─────────────────┘ │
└─────────────────────────────────────────────────────────┘
```

## 2. 技术选型

| 维度 | 选型 | 说明 |
|------|------|------|
| 前端框架 | Vue 3 + TypeScript | 组合式 API，响应式开发 |
| 构建工具 | Vite 6 | 极速热更新，无 Vue DevTools（已关闭） |
| 样式方案 | Tailwind CSS v4 | 深色科技风，`#0A0F1E` 背景，`#00D1FF` 霓虹色 |
| 图标库 | Lucide Vue Next | 轻量无障碍图标 |
| 状态管理 | Pinia | 类型安全的 Store |
| HTTP 客户端 | Axios | 请求拦截器自动注入 JWT Bearer Token |
| 后端框架 | NestJS | 模块化、依赖注入、TypeScript 原生 |
| 数据库 | MySQL >= 5.7 | 关系型，生产级可靠性 |
| ORM | TypeORM | 与 NestJS 深度集成，开发环境 autoSync |
| 认证 | JWT (7d) | 手动解析 Authorization 头，无 Passport Guard |
| 邮件 | Nodemailer / SMTP | 注册邮箱验证码、找回密码 |
| 流式对话 | SSE (text/event-stream) | AI 流式输出，实时打字机效果 |

## 3. 核心概念模型

### 3.1 用户 (User)

平台所有资源的所有者，提供身份隔离的基础。

| 字段 | 说明 |
|------|------|
| username | 登录名（唯一） |
| email | 邮箱（唯一，用于验证码） |
| passwordHash | bcrypt 哈希 |
| nickname / avatar | 显示名 / 头像 |
| role | `user`（普通）/ `admin`（管理员） |
| status | `active` / `disabled` |

### 3.2 智能体 (Agent)

平台的核心实体，代表一个可对话的 AI 角色，**按创建者用户隔离**。

| 字段 | 说明 |
|------|------|
| name / description | 名称 / 简介 |
| domain | 所属领域（business / finance 等） |
| instructions | System Prompt，定义 AI 行为 |
| icon / avatarUrl | Lucide 图标名 / 自定义头像 |
| externalUrl | 外部链接 |
| isPublic | 是否公开展示（未来广场功能）|
| status | `active` / `archived` |
| creator | → User（创建者，按用户隔离） |
| modelConnection | → ModelConnection（N:1） |
| skills | → Skill[]（N:N，可挂载多个技能） |
| mcpServices | → McpService[]（N:N，可挂载多个 MCP）|

### 3.3 技能 (Skill)

可复用的能力单元，**按创建者用户隔离**，可挂载到智能体。

| 字段 | 说明 |
|------|------|
| name / category | 名称 / 分类 |
| description | 描述 |
| docUrl | 面向用户的文档链接 |
| aiPrompt | **核心**：面向 AI 的 Markdown 执行指令 |
| status | `active` / `disabled` |
| creator | → User（创建者，按用户隔离） |

### 3.4 MCP 服务 (McpService)

外部可调用的 Model Context Protocol 服务，**全局公开**，所有用户均可使用，仅管理员可维护。

| 字段 | 说明 |
|------|------|
| name / description | 名称 / 描述 |
| connectionType | `SSE` / `StreamHTTP` / `RestApi` |
| config (JSON) | 服务配置，结构按 connectionType 不同：RestApi `{baseUrl,path,method,headers,params}` / SSE `{url,headers}` / StreamHTTP `{url,method,headers,bodyTemplate}` |
| apiKey | API Key（可选，自动附加到 Authorization 头）|
| docUrl | 文档地址 |
| status | `online` / `offline` / `error` |

### 3.5 模型连接 (ModelConnection)

平台对接的底层 LLM 节点，**全局共用**，由管理员维护。

| 字段 | 说明 |
|------|------|
| name / modelId | 连接名称 / 模型标识（如 gpt-4o）|
| protocol | `OpenAI` / `vLLM` / `Ollama` |
| baseUrl / apiKey | 服务地址 / 鉴权 Key |
| maxTokens | 最大上下文 Token 数 |

### 3.6 会话 (Conversation)

用户与智能体对话的上下文容器，**按用户隔离**。

| 字段 | 说明 |
|------|------|
| title | 会话标题 |
| agent | → Agent（N:1） |
| user | → User（N:1，关联当前登录用户）|

### 3.7 消息 (Message)

| 字段 | 说明 |
|------|------|
| conversationId | 关联会话（级联删除）|
| role | `user` / `assistant` / `system` |
| content | 消息正文（longtext，支持 Markdown）|
| metadata (JSON) | Tool Calling 调用记录、Token 用量等 |

## 4. 数据访问隔离策略

```
私有资源（按 creator_id / user_id 过滤）：
  Agent       → creator_id = 当前用户
  Skill       → creator_id = 当前用户
  Conversation → user_id   = 当前用户

公开资源（所有用户可读）：
  McpService       → 无用户过滤
  ModelConnection  → 无用户过滤
```

后端通过解析请求头 `Authorization: Bearer <JWT>` 获取 `userId`，封装于公共工具 `src/common/jwt-parser.ts`，在各 Controller 中注入。

## 5. 数据关系图

```
User ──────┬──── 1:N ────── Agent (creator)
           │                  │
           │                  ├── N:N ──── Skill (creator)
           │                  ├── N:N ──── McpService [公开]
           │                  └── N:1 ──── ModelConnection [公开]
           │
           └──── 1:N ────── Conversation (user)
                                │
                                └── 1:N ──── Message
```

## 6. 页面结构

```
/plaza           智能体广场    展示当前用户的智能体卡片
/studio          智能体工作室  对话 + 配置 + 历史会话（按用户隔离）
/capabilities    能力中心      技能（私有）+ MCP 服务（公开）
/admin           后台管理      仅管理员：技能/MCP/模型/用户管理
/login           登录页
```

## 7. 数据库表结构

### users
| 字段 | 类型 | 说明 |
|------|------|------|
| id | varchar(36) PK | UUID |
| username | varchar(50) UNIQUE | 登录名 |
| nickname | varchar(100) | 显示昵称 |
| email | varchar(100) UNIQUE | 邮箱 |
| password_hash | varchar(255) | bcrypt 哈希 |
| avatar | varchar(500) | 头像 URL |
| role | varchar(20) | user \| admin |
| status | varchar(20) | active \| disabled |
| created_at / updated_at | datetime(6) | - |

### skills（用户私有）
| 字段 | 类型 | 说明 |
|------|------|------|
| id | varchar(36) PK | UUID |
| name | varchar(100) | 技能名称 |
| description | text | 描述 |
| category | varchar(50) | 分类 |
| doc_url | varchar(500) | 文档地址 |
| ai_prompt | text | AI 执行指令（Markdown）|
| status | varchar(20) | active \| disabled |
| **creator_id** | varchar(36) FK→users | **创建者（用户隔离关键字段）** |
| created_at / updated_at | datetime(6) | - |

### mcp_services（全局公开）
| 字段 | 类型 | 说明 |
|------|------|------|
| id | varchar(36) PK | UUID |
| name | varchar(100) | 服务名称 |
| description | text | 描述 |
| connection_type | varchar(20) | SSE \| StreamHTTP \| RestApi |
| config | json | 服务配置（含端点、参数等，结构见 3.4）|
| api_key | varchar(500) | API Key（可选）|
| doc_url | varchar(500) | 文档地址 |
| status | varchar(20) | online \| offline \| error |
| created_at / updated_at | datetime(6) | - |

### model_connections（全局共用）
| 字段 | 类型 | 说明 |
|------|------|------|
| id | varchar(36) PK | UUID |
| name | varchar(100) | 连接名称 |
| model_id | varchar(50) | 模型标识（gpt-4o 等）|
| protocol | varchar(20) | OpenAI \| vLLM \| Ollama |
| base_url | varchar(500) | 服务 BaseURL |
| api_key | varchar(500) | API Key |
| max_tokens | int | 最大 Token 数 |
| status | varchar(20) | active \| disabled |
| created_at / updated_at | datetime(6) | - |

### agents（用户私有）
| 字段 | 类型 | 说明 |
|------|------|------|
| id | varchar(36) PK | UUID |
| name | varchar(100) | 智能体名称 |
| description | text | 简介 |
| domain | varchar(50) | 所属领域 |
| instructions | text | 系统提示词 |
| icon | varchar(50) | 图标名（Lucide）|
| avatar_url | varchar(500) | 自定义头像 |
| external_url | varchar(500) | 外部访问链接 |
| is_public | tinyint(1) | 是否公开展示（保留字段）|
| status | varchar(20) | active \| archived |
| **creator_id** | varchar(36) FK→users | **创建者（用户隔离关键字段）** |
| model_connection_id | varchar(36) FK→model_connections | 关联模型 |
| created_at / updated_at | datetime(6) | - |

### agent_skills（中间表，N:N）
| 字段 | 说明 |
|------|------|
| agent_id FK→agents | |
| skill_id FK→skills | |

### agent_mcp_services（中间表，N:N）
| 字段 | 说明 |
|------|------|
| agent_id FK→agents | |
| mcp_service_id FK→mcp_services | |

### conversations（用户私有）
| 字段 | 类型 | 说明 |
|------|------|------|
| id | varchar(36) PK | UUID |
| title | varchar(200) | 会话标题 |
| agent_id | varchar(36) FK→agents | 关联智能体（级联删除）|
| **user_id** | varchar(36) FK→users | **关联用户（用户隔离关键字段）** |
| created_at / updated_at | datetime(6) | - |

### messages
| 字段 | 类型 | 说明 |
|------|------|------|
| id | varchar(36) PK | UUID |
| conversation_id | varchar(36) FK→conversations | 关联会话（级联删除）|
| role | enum | user \| assistant \| system |
| content | longtext | 消息正文（支持 Markdown）|
| metadata | json | Tool Calling 记录、Token 用量等 |
| created_at | datetime(6) | 创建时间 |

## 8. 设计风格

| 属性 | 值 |
|------|-----|
| 主题 | 深色科技风 (Dark Tech Theme) |
| 背景色 | `#0A0F1E`（深空蓝黑）|
| 强调色 | `#00D1FF`（霓虹青）/ `#6366F1`（靛蓝紫）|
| 卡片风格 | 半透明毛玻璃 (`glass-card`) + 细边框发光 |
| 动画 | 平滑过渡、hover 微交互 |
| 字体 | 现代无衬线，层次清晰 |
| Logo | AI 生成的六边形神经网络节点图标（`/public/logo.png`）|
| 品牌名 | **AI Agent Center** |
