/**
 * 技能 API
 */

import request from './request'
import type { Skill, CreateSkillDto, UpdateSkillDto } from '@/types/skill'

/** 获取所有技能 */
export function getSkills() {
    return request.get<Skill[]>('/skills')
}

/** 创建技能 */
export function createSkill(data: CreateSkillDto) {
    return request.post<Skill>('/skills', data)
}

/** 更新技能 */
export function updateSkill(id: string, data: UpdateSkillDto) {
    return request.put<Skill>(`/skills/${id}`, data)
}

/** 删除技能 */
export function deleteSkill(id: string) {
    return request.delete(`/skills/${id}`)
}
