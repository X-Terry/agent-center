/**
 * 智能体 API
 */

import request from './request'
import type { Agent, CreateAgentDto, UpdateAgentDto } from '@/types/agent'

/** 获取所有智能体 */
export function getAgents() {
    return request.get<Agent[]>('/agents')
}

/** 获取单个智能体 */
export function getAgent(id: string) {
    return request.get<Agent>(`/agents/${id}`)
}

/** 创建智能体 */
export function createAgent(data: CreateAgentDto) {
    return request.post<Agent>('/agents', data)
}

/** 更新智能体 */
export function updateAgent(id: string, data: UpdateAgentDto) {
    return request.put<Agent>(`/agents/${id}`, data)
}

/** 删除智能体 */
export function deleteAgent(id: string) {
    return request.delete(`/agents/${id}`)
}
