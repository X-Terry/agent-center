/**
 * 技能（Skill）类型定义
 */

/** 技能 */
export interface Skill {
    id: string
    name: string
    description: string
    category: string
    docUrl?: string
    aiPrompt?: string
    createdAt?: string
    updatedAt?: string
}

/** 创建技能请求 */
export interface CreateSkillDto {
    name: string
    description: string
    category: string
    docUrl?: string
    aiPrompt?: string
}

/** 更新技能请求 */
export type UpdateSkillDto = Partial<CreateSkillDto>
