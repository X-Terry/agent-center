/**
 * 用户（User）类型定义
 */

/** 用户角色 */
export type UserRole = 'user' | 'admin'

/** 用户 */
export interface User {
    id: string
    username: string
    email: string
    avatar?: string
    role: UserRole
}
