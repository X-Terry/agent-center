/**
 * MCP 服务 API
 */

import request from './request'
import type { McpService, CreateMcpDto, UpdateMcpDto } from '@/types/mcp'

/** 获取所有 MCP 服务 */
export function getMcpServices() {
    return request.get<McpService[]>('/mcp-services')
}

/** 创建 MCP 服务 */
export function createMcpService(data: CreateMcpDto) {
    return request.post<McpService>('/mcp-services', data)
}

/** 更新 MCP 服务 */
export function updateMcpService(id: string, data: UpdateMcpDto) {
    return request.put<McpService>(`/mcp-services/${id}`, data)
}

/** 删除 MCP 服务 */
export function deleteMcpService(id: string) {
    return request.delete(`/mcp-services/${id}`)
}
