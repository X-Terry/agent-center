import request from './request'

export function getCaptchaApi(): Promise<{ id: string; svg: string }> {
  return request.get('/auth/captcha')
}
export function sendEmailCodeApi(email: string): Promise<{ message: string }> {
  return request.post('/auth/send-email-code', { email })
}
export function registerApi(dto: {
  username: string; email: string; password: string; confirmPassword: string; emailCode: string
}): Promise<{ message: string }> {
  return request.post('/auth/register', dto)
}
export function loginApi(dto: {
  username: string; password: string; captchaId: string; captchaCode: string
}): Promise<{ token: string; user: any }> {
  return request.post('/auth/login', dto)
}
export function getMeApi(token: string): Promise<any> {
  return request.get('/auth/me', { headers: { Authorization: `Bearer ${token}` } })
}
export function uploadAvatarApi(file: File): Promise<{ avatar: string }> {
  const form = new FormData()
  form.append('file', file)
  return request.post('/auth/avatar', form, { headers: { 'Content-Type': 'multipart/form-data' } })
}
export function changePasswordApi(dto: {
  oldPassword: string; newPassword: string; confirmPassword: string
}): Promise<{ message: string }> {
  return request.post('/auth/change-password', dto)
}
export function resetPasswordApi(dto: {
  email: string; emailCode: string; newPassword: string; confirmPassword: string
}): Promise<{ message: string }> {
  return request.post('/auth/reset-password', dto)
}
export function getUsersApi(): Promise<any[]> {
  return request.get('/auth/users')
}
export function updateUserRoleApi(userId: string, role: 'admin' | 'user'): Promise<{ message: string }> {
  return request.patch(`/auth/users/${userId}/role`, { role })
}
export function adminResetPasswordApi(userId: string, newPassword: string): Promise<{ message: string }> {
  return request.patch(`/auth/users/${userId}/password`, { newPassword })
}
