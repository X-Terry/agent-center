/**
 * 智能体（Agent）类型定义
 */

/** 智能体所属领域 */
export type AgentDomain = 'business' | 'finance' | 'financial' | 'hr' | 'it'


/** 智能体配置（backend 返回，skills/mcpServices 是对象数组） */
export interface Agent {
    id: string
    name: string
    description: string
    domain: AgentDomain
    instructions: string
    skills: any[]        // 后端返回完整 Skill 对象数组
    mcpServices?: any[]  // 后端返回完整 McpService 对象数组
    externalUrl?: string
    icon: string
    modelConnectionId?: string
    createdAt?: string
    updatedAt?: string
}

/** 创建/更新智能体请求（前端发送 ID 数组） */
export interface CreateAgentDto {
    name: string
    description: string
    domain: AgentDomain
    instructions: string
    skillIds?: string[]
    mcpServiceIds?: string[]
    externalUrl?: string
    icon: string
    modelConnectionId?: string
}

/** 更新智能体请求 */
export type UpdateAgentDto = Partial<CreateAgentDto>
