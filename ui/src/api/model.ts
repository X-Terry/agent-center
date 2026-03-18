/**
 * 模型连接 API
 */

import request from './request'
import type { ModelConnection, CreateModelDto, UpdateModelDto } from '@/types/model'

/** 获取所有模型连接 */
export function getModels() {
    return request.get<ModelConnection[]>('/models')
}

/** 创建模型连接 */
export function createModel(data: CreateModelDto) {
    return request.post<ModelConnection>('/models', data)
}

/** 更新模型连接 */
export function updateModel(id: string, data: UpdateModelDto) {
    return request.put<ModelConnection>(`/models/${id}`, data)
}

/** 删除模型连接 */
export function deleteModel(id: string) {
    return request.delete(`/models/${id}`)
}
