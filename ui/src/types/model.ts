/**
 * 模型连接（Model Connection）类型定义
 */

/** 模型协议 */
export type ModelProtocol = 'OpenAI' | 'Ollama'

/** 模型连接 */
export interface ModelConnection {
    id: string
    name: string
    modelId?: string
    protocol: ModelProtocol
    baseUrl: string
    apiKey?: string
    createdAt?: string
    updatedAt?: string
}

/** 创建模型连接请求 */
export interface CreateModelDto {
    name: string
    protocol: ModelProtocol
    baseUrl: string
    apiKey?: string
}

/** 更新模型连接请求 */
export type UpdateModelDto = Partial<CreateModelDto>
