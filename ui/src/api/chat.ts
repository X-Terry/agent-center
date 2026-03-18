/**
 * 聊天 API
 */

import request from './request'
import type { Message, CreateMessageDto } from '@/types/chat'

/** 获取智能体的聊天消息 */
export function getMessages(agentId: string) {
    return request.get<Message[]>(`/messages/${agentId}`)
}

/** 发送消息 */
export function sendMessage(data: CreateMessageDto) {
    return request.post<Message>('/messages', data)
}

/** 清空智能体的聊天记录 */
export function clearMessages(agentId: string) {
    return request.delete(`/messages/${agentId}`)
}

/** 发送消息到 AI 并获取回复（流式） */
export function chatWithAgent(agentId: string, message: string) {
    return request.post<{ reply: string }>(`/chat/${agentId}`, { message })
}
