/**
 * MCP 服务类型定义（单一职责原则：每个 MCP = 一个原子能力）
 */

export type McpConnectionType = 'SSE' | 'StreamHTTP' | 'RestApi'
export type McpStatus = 'online' | 'offline' | 'error'

/** Query/Body 参数定义 */
export interface McpParam {
    key: string
    required: boolean
    description: string
    defaultValue?: string
}

/**
 * MCP 服务扁平化配置
 * - RestApi:    { baseUrl, path, method, headers, params }
 * - SSE:        { url, headers }
 * - StreamHTTP: { url, method, headers, bodyTemplate }
 */
export interface McpConfig {
    // RestApi
    baseUrl?: string
    path?: string           // 如 /flow/query/customer
    method?: string         // GET | POST | PUT | DELETE
    params?: McpParam[]
    // SSE
    url?: string
    // StreamHTTP
    bodyTemplate?: string
    // 通用
    headers?: Record<string, string>
}

/** MCP 服务 */
export interface McpService {
    id: string
    name: string
    connectionType: McpConnectionType
    description?: string
    apiKey?: string
    docUrl?: string
    status: McpStatus
    config?: McpConfig
    createdAt?: string
    updatedAt?: string
}

/** 创建 MCP 服务请求 */
export interface CreateMcpDto {
    name: string
    connectionType: McpConnectionType
    description?: string
    apiKey?: string
    docUrl?: string
    config?: McpConfig
}

export type UpdateMcpDto = Partial<CreateMcpDto>
