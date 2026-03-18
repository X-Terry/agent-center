/**
 * 模型连接状态管理
 */

import { defineStore } from 'pinia'
import { ref } from 'vue'
import type { ModelConnection, CreateModelDto, UpdateModelDto } from '@/types/model'
import * as modelApi from '@/api/model'

export const useModelStore = defineStore('model', () => {
    const models = ref<ModelConnection[]>([])
    const loading = ref(false)

    async function fetchModels() {
        loading.value = true
        try {
            const data = await modelApi.getModels()
            models.value = data as unknown as ModelConnection[]
        } catch (error) {
            console.error('获取模型连接列表失败:', error)
        } finally {
            loading.value = false
        }
    }

    async function addModel(data: CreateModelDto) {
        const newModel = await modelApi.createModel(data) as unknown as ModelConnection
        models.value.push(newModel)
        return newModel
    }

    async function editModel(id: string, data: UpdateModelDto) {
        const updated = await modelApi.updateModel(id, data) as unknown as ModelConnection
        const index = models.value.findIndex(m => m.id === id)
        if (index !== -1) models.value[index] = updated
        return updated
    }

    async function removeModel(id: string) {
        await modelApi.deleteModel(id)
        models.value = models.value.filter(m => m.id !== id)
    }

    return { models, loading, fetchModels, addModel, editModel, removeModel }
})
