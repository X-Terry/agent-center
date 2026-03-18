/**
 * 智能体状态管理
 */

import { defineStore } from 'pinia'
import { ref } from 'vue'
import type { Agent, CreateAgentDto, UpdateAgentDto } from '@/types/agent'
import * as agentApi from '@/api/agent'

export const useAgentStore = defineStore('agent', () => {
    /** 智能体列表 */
    const agents = ref<Agent[]>([])

    /** 当前选中的智能体 */
    const selectedAgent = ref<Agent | null>(null)

    /** 历史交互过的智能体 */
    const historyAgents = ref<Agent[]>([])

    /** 加载中 */
    const loading = ref(false)

    /** 获取全部智能体 */
    async function fetchAgents() {
        loading.value = true
        try {
            const data = await agentApi.getAgents()
            agents.value = data as unknown as Agent[]
        } catch (error) {
            console.error('获取智能体列表失败:', error)
        } finally {
            loading.value = false
        }
    }

    /** 选中智能体 */
    function selectAgent(agent: Agent) {
        selectedAgent.value = agent
        // 添加到历史记录（去重）
        if (!historyAgents.value.find(a => a.id === agent.id)) {
            historyAgents.value.unshift(agent)
        }
    }

    /** 创建智能体 */
    async function addAgent(data: CreateAgentDto) {
        const newAgent = await agentApi.createAgent(data) as unknown as Agent
        agents.value.push(newAgent)
        return newAgent
    }

    /** 更新智能体 */
    async function editAgent(id: string, data: UpdateAgentDto) {
        const updated = await agentApi.updateAgent(id, data) as unknown as Agent
        const index = agents.value.findIndex(a => a.id === id)
        if (index !== -1) agents.value[index] = updated
        if (selectedAgent.value?.id === id) selectedAgent.value = updated
        return updated
    }

    /** 删除智能体 */
    async function removeAgent(id: string) {
        await agentApi.deleteAgent(id)
        agents.value = agents.value.filter(a => a.id !== id)
        if (selectedAgent.value?.id === id) selectedAgent.value = null
    }

    return {
        agents,
        selectedAgent,
        historyAgents,
        loading,
        fetchAgents,
        selectAgent,
        addAgent,
        editAgent,
        removeAgent,
    }
})
