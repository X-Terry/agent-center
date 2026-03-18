/**
 * API 请求层 - Axios 封装
 * 统一请求拦截、响应拦截和错误处理
 */

import axios from 'axios'
import type { AxiosInstance, AxiosResponse, InternalAxiosRequestConfig } from 'axios'

/** 统一 API 响应格式 */
export interface ApiResponse<T = unknown> {
    code: number
    data: T
    message: string
}

/** 创建 Axios 实例 */
const request: AxiosInstance = axios.create({
    baseURL: '/api',
    timeout: 15000,
    headers: {
        'Content-Type': 'application/json',
    },
})

/** 请求拦截器 */
request.interceptors.request.use(
    (config: InternalAxiosRequestConfig) => {
        const token = localStorage.getItem('auth_token')
        if (token) config.headers.Authorization = `Bearer ${token}`
        return config
    },
    (error) => Promise.reject(error),
)

/** 响应拦截器 */
request.interceptors.response.use(
    (response: AxiosResponse) => response.data,
    (error) => {
        const message = error.response?.data?.message || error.message || '请求失败'
        console.error('[API Error]', message)
        // 401 未授权 → 清除 token 跳转登录（避免导入循环，直接操作 location）
        if (error.response?.status === 401) {
            localStorage.removeItem('auth_token')
            if (window.location.pathname !== '/login') {
                window.location.href = '/login'
            }
        }
        return Promise.reject(error)
    },
)

export default request
