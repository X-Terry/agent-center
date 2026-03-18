-- ============================================================
-- Agent Center - 数据库初始化脚本
-- 更新时间：2026-03-18
-- MySQL >= 5.7 / MariaDB >= 10.3
-- 此脚本包含完整的建表结构（含历次变更），可从零创建数据库
-- ============================================================

-- 1. 创建数据库（如已存在则跳过）
CREATE DATABASE IF NOT EXISTS `agent_center`
    CHARACTER SET utf8mb4
    COLLATE utf8mb4_unicode_ci;

USE `agent_center`;

-- ============================================================
-- 2. 用户表
-- ============================================================
CREATE TABLE IF NOT EXISTS `users` (
    `id`            VARCHAR(36)     NOT NULL,
    `username`      VARCHAR(50)     NOT NULL COMMENT '登录名',
    `nickname`      VARCHAR(100)    NULL     COMMENT '显示昵称',
    `email`         VARCHAR(100)    NOT NULL COMMENT '邮箱',
    `password_hash` VARCHAR(255)    NOT NULL COMMENT '密码哈希',
    `avatar`        VARCHAR(500)    NULL     COMMENT '头像URL',
    `role`          VARCHAR(20)     NOT NULL DEFAULT 'user'   COMMENT 'user | admin',
    `status`        VARCHAR(20)     NOT NULL DEFAULT 'active' COMMENT 'active | disabled',
    `created_at`    DATETIME(6)     NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    `updated_at`    DATETIME(6)     NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
    PRIMARY KEY (`id`),
    UNIQUE KEY `uq_users_username` (`username`),
    UNIQUE KEY `uq_users_email`    (`email`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================
-- 3. 技能表（按用户隔离，每个用户只能看到自己创建的技能）
-- ============================================================
CREATE TABLE IF NOT EXISTS `skills` (
    `id`          VARCHAR(36)  NOT NULL,
    `name`        VARCHAR(100) NOT NULL COMMENT '技能名称',
    `description` TEXT         NULL     COMMENT '描述',
    `category`    VARCHAR(50)  NOT NULL DEFAULT '数据处理' COMMENT '技能分类',
    `doc_url`     VARCHAR(500) NULL     COMMENT '文档地址',
    `ai_prompt`   TEXT         NULL     COMMENT '面向 AI 的执行指令（Markdown）',
    `status`      VARCHAR(20)  NOT NULL DEFAULT 'active'   COMMENT 'active | disabled',
    `creator_id`  VARCHAR(36)  NULL     COMMENT '创建者 user.id',
    `created_at`  DATETIME(6)  NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    `updated_at`  DATETIME(6)  NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
    PRIMARY KEY (`id`),
    KEY `idx_skills_creator` (`creator_id`),
    CONSTRAINT `fk_skills_creator`
        FOREIGN KEY (`creator_id`) REFERENCES `users` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================
-- 4. MCP 服务表（全局公开，所有用户均可使用）
--    config 字段结构：
--      RestApi:    { baseUrl, path, method, headers, params:[{key,required,description,defaultValue}] }
--      SSE:        { url, headers }
--      StreamHTTP: { url, method, headers, bodyTemplate }
-- ============================================================
CREATE TABLE IF NOT EXISTS `mcp_services` (
    `id`              VARCHAR(36)  NOT NULL,
    `name`            VARCHAR(100) NOT NULL COMMENT '服务名称',
    `description`     TEXT         NULL     COMMENT '描述',
    `connection_type` VARCHAR(20)  NOT NULL DEFAULT 'RestApi' COMMENT 'SSE | StreamHTTP | RestApi',
    `config`          JSON         NULL     COMMENT '服务配置（含端点、参数等，结构见注释）',
    `api_key`         VARCHAR(500) NULL     COMMENT 'API Key（可选，自动附加到 Authorization 头）',
    `doc_url`         VARCHAR(500) NULL     COMMENT '文档地址',
    `status`          VARCHAR(20)  NOT NULL DEFAULT 'online' COMMENT 'online | offline | error',
    `created_at`      DATETIME(6)  NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    `updated_at`      DATETIME(6)  NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
    PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================
-- 5. 模型连接表（全局共用，由管理员维护）
-- ============================================================
CREATE TABLE IF NOT EXISTS `model_connections` (
    `id`         VARCHAR(36)  NOT NULL,
    `name`       VARCHAR(100) NOT NULL COMMENT '连接名称',
    `model_id`   VARCHAR(50)  NOT NULL COMMENT '模型标识，如 gpt-4o / qwen2.5',
    `protocol`   VARCHAR(20)  NOT NULL DEFAULT 'OpenAI' COMMENT 'OpenAI | vLLM | Ollama',
    `base_url`   VARCHAR(500) NOT NULL COMMENT '服务 BaseURL',
    `api_key`    VARCHAR(500) NULL     COMMENT 'API Key',
    `max_tokens` INT          NULL     COMMENT '最大上下文 Token 数',
    `status`     VARCHAR(20)  NOT NULL DEFAULT 'active' COMMENT 'active | disabled',
    `created_at` DATETIME(6)  NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    `updated_at` DATETIME(6)  NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
    PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================
-- 6. 智能体表（按用户隔离，每个用户只能看到自己创建的智能体）
-- ============================================================
CREATE TABLE IF NOT EXISTS `agents` (
    `id`                    VARCHAR(36)   NOT NULL,
    `name`                  VARCHAR(100)  NOT NULL COMMENT '智能体名称',
    `description`           TEXT          NULL     COMMENT '简介',
    `domain`                VARCHAR(50)   NOT NULL DEFAULT 'business' COMMENT '所属领域',
    `instructions`          TEXT          NULL     COMMENT '系统提示词（System Prompt）',
    `icon`                  VARCHAR(50)   NOT NULL DEFAULT 'Bot' COMMENT '图标名称（Lucide icon）',
    `avatar_url`            VARCHAR(500)  NULL     COMMENT '自定义头像图片 URL',
    `external_url`          VARCHAR(500)  NULL     COMMENT '外部访问链接',
    `is_public`             TINYINT(1)    NOT NULL DEFAULT 0 COMMENT '是否在广场公开展示',
    `status`                VARCHAR(20)   NOT NULL DEFAULT 'active' COMMENT 'active | archived',
    `creator_id`            VARCHAR(36)   NULL     COMMENT '创建者 user.id',
    `model_connection_id`   VARCHAR(36)   NULL     COMMENT '关联模型连接 id',
    `created_at`            DATETIME(6)   NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    `updated_at`            DATETIME(6)   NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
    PRIMARY KEY (`id`),
    KEY `idx_agents_creator`    (`creator_id`),
    KEY `idx_agents_model`      (`model_connection_id`),
    CONSTRAINT `fk_agents_creator`
        FOREIGN KEY (`creator_id`) REFERENCES `users` (`id`) ON DELETE SET NULL,
    CONSTRAINT `fk_agents_model`
        FOREIGN KEY (`model_connection_id`) REFERENCES `model_connections` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================
-- 7. 智能体 ↔ 技能 中间表（N:N）
-- ============================================================
CREATE TABLE IF NOT EXISTS `agent_skills` (
    `agent_id` VARCHAR(36) NOT NULL,
    `skill_id` VARCHAR(36) NOT NULL,
    PRIMARY KEY (`agent_id`, `skill_id`),
    KEY `idx_agent_skills_skill` (`skill_id`),
    CONSTRAINT `fk_agent_skills_agent`
        FOREIGN KEY (`agent_id`) REFERENCES `agents` (`id`) ON DELETE CASCADE,
    CONSTRAINT `fk_agent_skills_skill`
        FOREIGN KEY (`skill_id`) REFERENCES `skills` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================
-- 8. 智能体 ↔ MCP 服务 中间表（N:N）
-- ============================================================
CREATE TABLE IF NOT EXISTS `agent_mcp_services` (
    `agent_id`       VARCHAR(36) NOT NULL,
    `mcp_service_id` VARCHAR(36) NOT NULL,
    PRIMARY KEY (`agent_id`, `mcp_service_id`),
    KEY `idx_agent_mcp_mcp` (`mcp_service_id`),
    CONSTRAINT `fk_agent_mcp_agent`
        FOREIGN KEY (`agent_id`)       REFERENCES `agents`       (`id`) ON DELETE CASCADE,
    CONSTRAINT `fk_agent_mcp_service`
        FOREIGN KEY (`mcp_service_id`) REFERENCES `mcp_services` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================
-- 9. 会话表（按用户隔离，每个用户只能看到自己的对话历史）
-- ============================================================
CREATE TABLE IF NOT EXISTS `conversations` (
    `id`         VARCHAR(36)  NOT NULL,
    `title`      VARCHAR(200) NOT NULL DEFAULT '新对话' COMMENT '会话标题',
    `agent_id`   VARCHAR(36)  NOT NULL COMMENT '关联智能体',
    `user_id`    VARCHAR(36)  NULL     COMMENT '关联用户',
    `created_at` DATETIME(6)  NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    `updated_at` DATETIME(6)  NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
    PRIMARY KEY (`id`),
    KEY `idx_conversations_agent`  (`agent_id`),
    KEY `idx_conversations_user`   (`user_id`),
    CONSTRAINT `fk_conversations_agent`
        FOREIGN KEY (`agent_id`) REFERENCES `agents` (`id`) ON DELETE CASCADE,
    CONSTRAINT `fk_conversations_user`
        FOREIGN KEY (`user_id`)  REFERENCES `users`  (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================
-- 10. 消息表
-- ============================================================
CREATE TABLE IF NOT EXISTS `messages` (
    `id`              VARCHAR(36)                        NOT NULL,
    `conversation_id` VARCHAR(36)                        NOT NULL COMMENT '关联会话',
    `role`            ENUM('user','assistant','system')  NOT NULL DEFAULT 'user' COMMENT '消息角色',
    `content`         LONGTEXT                           NOT NULL COMMENT '消息正文（支持 Markdown）',
    `metadata`        JSON                               NULL     COMMENT 'Token 用量、工具调用等',
    `created_at`      DATETIME(6)                        NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    PRIMARY KEY (`id`),
    KEY `idx_messages_conversation` (`conversation_id`),
    CONSTRAINT `fk_messages_conversation`
        FOREIGN KEY (`conversation_id`) REFERENCES `conversations` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================
-- 完成 - 共创建 9 张表
-- users / skills / mcp_services / model_connections /
-- agents / agent_skills / agent_mcp_services /
-- conversations / messages
--
-- 数据隔离策略：
--   - agents, skills, conversations：按 creator_id / user_id 隔离（每用户私有）
--   - mcp_services, model_connections：全局公开，所有用户可用
-- ============================================================
SELECT '数据库初始化完成！' AS message;
