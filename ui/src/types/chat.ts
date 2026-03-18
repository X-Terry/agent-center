/**
 * 聊天消息（Chat）类型定义
 */

/** 消息角色 */
export type MessageRole = 'user' | 'model' | 'divider'

/** 聊天消息 */
export interface Message {
    id?: number
    conversationId?: string
    role: MessageRole
    text: string
    timestamp: number
}

/** 对话 */
export interface Conversation {
    id: string
    agentId: string
    userId?: string
    createdAt?: string
}

/** 发送消息请求 */
export interface CreateMessageDto {
    agentId: string
    role: MessageRole
    text: string
    timestamp: number
}
