/**
 * 聊天状态管理
 */

import { defineStore } from 'pinia'
import { ref } from 'vue'
import type { Message, CreateMessageDto } from '@/types/chat'
import * as chatApi from '@/api/chat'

export const useChatStore = defineStore('chat', () => {
    const messages = ref<Message[]>([])
    const isTyping = ref(false)
    const loading = ref(false)

    /** 获取指定智能体的消息 */
    async function fetchMessages(agentId: string) {
        loading.value = true
        try {
            const data = await chatApi.getMessages(agentId)
            messages.value = data as unknown as Message[]
        } catch (error) {
            console.error('获取消息失败:', error)
        } finally {
            loading.value = false
        }
    }

    /** 发送消息 */
    async function sendMessage(data: CreateMessageDto) {
        const userMsg: Message = {
            role: data.role,
            text: data.text,
            timestamp: data.timestamp,
        }
        messages.value.push(userMsg)

        try {
            await chatApi.sendMessage(data)
        } catch (error) {
            console.error('发送消息失败:', error)
        }
    }

    /** 发送消息到 AI 并获取回复 */
    async function chat(agentId: string, message: string) {
        isTyping.value = true
        try {
            const data = await chatApi.chatWithAgent(agentId, message) as unknown as { reply: string }
            const modelMsg: Message = {
                role: 'model',
                text: data.reply,
                timestamp: Date.now(),
            }
            messages.value.push(modelMsg)
            return modelMsg
        } catch (error) {
            console.error('AI 回复失败:', error)
            const errorMsg: Message = {
                role: 'model',
                text: '连接AI服务时出错，请检查网络或API配置。',
                timestamp: Date.now(),
            }
            messages.value.push(errorMsg)
            return errorMsg
        } finally {
            isTyping.value = false
        }
    }

    /** 添加分割线 */
    function addDivider(agentId: string) {
        const dividerMsg: Message = { role: 'divider', text: '---', timestamp: Date.now() }
        messages.value.push(dividerMsg)
        chatApi.sendMessage({ agentId, ...dividerMsg })
    }

    /** 清空消息 */
    async function clearMessages(agentId: string) {
        await chatApi.clearMessages(agentId)
        messages.value = []
    }

    return { messages, isTyping, loading, fetchMessages, sendMessage, chat, addDivider, clearMessages }
})
