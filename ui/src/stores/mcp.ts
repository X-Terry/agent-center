/**
 * MCP 服务状态管理
 */

import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import type { McpService, CreateMcpDto, UpdateMcpDto } from '@/types/mcp'
import * as mcpApi from '@/api/mcp'

export const useMcpStore = defineStore('mcp', () => {
    const mcpServices = ref<McpService[]>([])
    const loading = ref(false)
    const filter = ref('全部类型')

    const filteredServices = computed(() => {
        if (filter.value === '全部类型') return mcpServices.value
        return mcpServices.value.filter(m => m.connectionType === filter.value)
    })

    const connectionTypes = computed(() => {
        return [...new Set(mcpServices.value.map(m => m.connectionType).filter(Boolean))]
    })

    async function fetchMcpServices() {
        loading.value = true
        try {
            const data = await mcpApi.getMcpServices()
            mcpServices.value = data as unknown as McpService[]
        } catch (error) {
            console.error('获取 MCP 服务列表失败:', error)
        } finally {
            loading.value = false
        }
    }

    async function addMcpService(data: CreateMcpDto) {
        const newMcp = await mcpApi.createMcpService(data) as unknown as McpService
        mcpServices.value.push(newMcp)
        return newMcp
    }

    async function editMcpService(id: string, data: UpdateMcpDto) {
        const updated = await mcpApi.updateMcpService(id, data) as unknown as McpService
        const index = mcpServices.value.findIndex(m => m.id === id)
        if (index !== -1) mcpServices.value[index] = updated
        return updated
    }

    async function removeMcpService(id: string) {
        await mcpApi.deleteMcpService(id)
        mcpServices.value = mcpServices.value.filter(m => m.id !== id)
    }

    return { mcpServices, loading, filter, filteredServices, connectionTypes, fetchMcpServices, addMcpService, editMcpService, removeMcpService }
})
