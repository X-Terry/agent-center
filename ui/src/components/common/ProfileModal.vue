<script setup lang="ts">
/**
 * ProfileModal —— 个人中心账号信息弹窗
 * Tabs: 头像管理 / 修改密码 / 重置密码
 */
import { ref, computed, reactive, watch } from 'vue'
import { XCircle, Camera, Lock, KeyRound, Loader2, Eye, EyeOff, CheckCircle2, AtSign } from 'lucide-vue-next'
import { useAuthStore } from '@/stores/auth'
import { uploadAvatarApi, changePasswordApi, resetPasswordApi, sendEmailCodeApi } from '@/api/auth'
import { useI18n } from '@/i18n/useI18n'

const props = defineProps<{ visible: boolean }>()
const emit = defineEmits<{ close: [] }>()

const authStore = useAuthStore()
const { t } = useI18n()

const activeTab = ref<'avatar' | 'change' | 'reset'>('avatar')

// ── 头像 URL ──────────────────────────────────────────────────
const avatarUrl = computed(() => {
  const av = authStore.user?.avatar
  if (!av) return ''
  return av.startsWith('http') ? av : `http://localhost:3001${av}`
})
const avatarText = computed(() => (authStore.user?.username || '?').slice(0, 2).toUpperCase())
const displayName = computed(() => authStore.user?.nickname || authStore.user?.username || '')
const displayEmail = computed(() => authStore.user?.email || '')

// ── 头像上传 ──────────────────────────────────────────────────
const fileInputRef = ref<HTMLInputElement | null>(null)
const uploading = ref(false)
const avatarSuccess = ref(false)

async function handleFileChange(e: Event) {
  const file = (e.target as HTMLInputElement).files?.[0]
  if (!file) return
  uploading.value = true
  avatarSuccess.value = false
  try {
    const res = await uploadAvatarApi(file)
    if (authStore.user) authStore.setUser({ ...authStore.user, avatar: res.avatar })
    avatarSuccess.value = true
  } catch (err: any) {
    alert(err?.response?.data?.message ?? '上传失败')
  } finally {
    uploading.value = false
    if (fileInputRef.value) fileInputRef.value.value = ''
  }
}

// ── 修改密码 ──────────────────────────────────────────────────
const changePwd = reactive({ old: '', new: '', confirm: '' })
const changePwdLoading = ref(false)
const changePwdMsg = ref<{ type: 'success' | 'error'; text: string } | null>(null)
const showOld = ref(false), showNew = ref(false), showConfirm = ref(false)

async function submitChangePwd() {
  changePwdMsg.value = null
  changePwdLoading.value = true
  try {
    const res = await changePasswordApi({ oldPassword: changePwd.old, newPassword: changePwd.new, confirmPassword: changePwd.confirm })
    changePwdMsg.value = { type: 'success', text: res.message }
    changePwd.old = changePwd.new = changePwd.confirm = ''
  } catch (e: any) {
    changePwdMsg.value = { type: 'error', text: e?.response?.data?.message ?? '修改失败' }
  } finally {
    changePwdLoading.value = false
  }
}

// ── 重置密码 ──────────────────────────────────────────────────
const resetPwd = reactive({ email: '', emailCode: '', new: '', confirm: '' })
const resetPwdLoading = ref(false)
const resetPwdMsg = ref<{ type: 'success' | 'error'; text: string } | null>(null)
const sendCodeLoading = ref(false)
const countdown = ref(0)
let countdownTimer: ReturnType<typeof setInterval> | null = null
const showResetNew = ref(false), showResetConfirm = ref(false)

// 自动填充当前用户邮箱
watch(() => props.visible, (v) => {
  if (v) {
    resetPwd.email = authStore.user?.email ?? ''
    resetPwd.emailCode = ''
    resetPwd.new = ''
    resetPwd.confirm = ''
    changePwd.old = ''
    changePwd.new = ''
    changePwd.confirm = ''
    changePwdMsg.value = null
    resetPwdMsg.value = null
  }
})

async function sendResetCode() {
  if (!resetPwd.email) return
  sendCodeLoading.value = true
  try {
    await sendEmailCodeApi(resetPwd.email)
    countdown.value = 60
    countdownTimer = setInterval(() => {
      countdown.value--
      if (countdown.value <= 0) { clearInterval(countdownTimer!); countdown.value = 0 }
    }, 1000)
  } catch (e: any) {
    resetPwdMsg.value = { type: 'error', text: e?.response?.data?.message ?? '发送失败' }
  } finally {
    sendCodeLoading.value = false
  }
}

async function submitResetPwd() {
  resetPwdMsg.value = null
  resetPwdLoading.value = true
  try {
    const res = await resetPasswordApi({
      email: resetPwd.email, emailCode: resetPwd.emailCode,
      newPassword: resetPwd.new, confirmPassword: resetPwd.confirm,
    })
    resetPwdMsg.value = { type: 'success', text: res.message }
    resetPwd.emailCode = resetPwd.new = resetPwd.confirm = ''
  } catch (e: any) {
    resetPwdMsg.value = { type: 'error', text: e?.response?.data?.message ?? '重置失败' }
  } finally {
    resetPwdLoading.value = false
  }
}

</script>

<template>
  <Teleport to="body">
    <Transition enter-active-class="transition duration-200" enter-from-class="opacity-0 scale-95"
      leave-active-class="transition duration-150" leave-to-class="opacity-0 scale-95">
      <div v-if="visible" class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
        <div class="glass-panel w-full max-w-lg rounded-3xl shadow-2xl border border-white/10 overflow-hidden flex flex-col" style="max-height:90vh">

          <!-- 标题栏 -->
          <div class="p-5 border-b border-white/10 flex items-center justify-between shrink-0">
            <h2 class="text-base font-bold text-white flex items-center gap-2">
              <div class="w-8 h-8 rounded-full overflow-hidden flex-shrink-0">
                <img v-if="avatarUrl" :src="avatarUrl" class="w-full h-full object-cover" />
                <div v-else class="w-full h-full bg-gradient-to-br from-[#9e8ab8] to-[#8ab4c8] flex items-center justify-center text-white text-xs font-bold">{{ avatarText }}</div>
              </div>
              <span>{{ displayName }}</span>
              <span class="text-white/30 font-normal text-xs">{{ displayEmail }}</span>
            </h2>
            <button @click="emit('close')" class="p-2 hover:bg-white/5 rounded-full text-white/40 hover:text-white transition-all">
              <XCircle :size="20" />
            </button>
          </div>

          <!-- Tab 栏 -->
          <div class="flex border-b border-white/10 shrink-0 flex-wrap">
            <button v-for="tab in [
              { key: 'avatar', icon: Camera, label: t.profile.avatar },
              { key: 'change', icon: Lock, label: t.profile.changePassword },
              { key: 'reset', icon: KeyRound, label: t.profile.resetPassword },
            ]" :key="tab.key"
              @click="activeTab = tab.key as any"
              :class="['flex-1 flex items-center justify-center gap-2 py-3 text-xs font-semibold transition-all',
                activeTab === tab.key ? 'text-[#b8a8cc] border-b-2 border-[#9e8ab8] bg-white/3' : 'text-white/40 hover:text-white/70']">
              <component :is="tab.icon" :size="14" />{{ tab.label }}
            </button>
          </div>

          <!-- 内容区 -->
          <div class="flex-1 overflow-y-auto p-6 custom-scrollbar">

            <!-- ── 修改头像 ── -->
            <div v-if="activeTab === 'avatar'" class="flex flex-col items-center gap-6">
              <!-- 头像预览 + 上传 -->
              <div class="relative group cursor-pointer" @click="fileInputRef?.click()">
                <div class="w-28 h-28 rounded-full overflow-hidden ring-4 ring-[#9e8ab8]/30 shadow-xl">
                  <img v-if="avatarUrl" :src="avatarUrl" class="w-full h-full object-cover" />
                  <div v-else class="w-full h-full bg-gradient-to-br from-[#9e8ab8] to-[#8ab4c8] flex items-center justify-center text-white text-3xl font-bold">{{ avatarText }}</div>
                </div>
                <div class="absolute inset-0 rounded-full bg-black/55 flex flex-col items-center justify-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                  <Loader2 v-if="uploading" :size="22" class="animate-spin text-white" />
                  <Camera v-else :size="22" class="text-white" />
                  <span class="text-white text-[10px]">{{ uploading ? '上传中...' : '点击更换' }}</span>
                </div>
              </div>

              <div v-if="avatarSuccess" class="flex items-center gap-2 text-emerald-400 text-sm">
                <CheckCircle2 :size="16" /> {{ t.profile.uploadSuccess }}
              </div>

              <div class="text-center text-white/40 text-xs space-y-1">
                <p>{{ t.profile.clickToChange }}</p>
                <p>{{ t.profile.fileHint }}</p>
              </div>

              <button @click="fileInputRef?.click()" :disabled="uploading"
                class="px-8 py-2.5 rounded-xl text-sm font-semibold text-white transition-all"
                style="background:linear-gradient(135deg,#9e8ab8,#8ab4c8);box-shadow:0 4px 16px rgba(158,138,184,0.35)">
                <Loader2 v-if="uploading" :size="14" class="inline animate-spin mr-2" />
                {{ t.profile.selectNew }}
              </button>

              <input ref="fileInputRef" type="file" accept="image/jpeg,image/png,image/webp,image/gif" class="hidden" @change="handleFileChange" />
            </div>

            <!-- ── 修改密码 ── -->
            <div v-else-if="activeTab === 'change'" class="space-y-4">
              <div class="field-group">
                <label class="field-label">{{ t.profile.oldPwd }}</label>
                <div class="field-wrap">
                  <Lock :size="15" class="field-icon" />
                  <input :type="showOld ? 'text' : 'password'" v-model="changePwd.old" :placeholder="t.profile.oldPwd" autocomplete="off" class="field-input" />
                  <button type="button" class="toggle-btn" @click="showOld = !showOld"><component :is="showOld ? EyeOff : Eye" :size="14" /></button>
                </div>
              </div>
              <div class="field-group">
                <label class="field-label">{{ t.profile.newPwd }}</label>
                <div class="field-wrap">
                  <Lock :size="15" class="field-icon" />
                  <input :type="showNew ? 'text' : 'password'" v-model="changePwd.new" :placeholder="t.profile.minLen" autocomplete="new-password" class="field-input" />
                  <button type="button" class="toggle-btn" @click="showNew = !showNew"><component :is="showNew ? EyeOff : Eye" :size="14" /></button>
                </div>
              </div>
              <div class="field-group">
                <label class="field-label">{{ t.profile.confirmPwd }}</label>
                <div class="field-wrap">
                  <Lock :size="15" class="field-icon" />
                  <input :type="showConfirm ? 'text' : 'password'" v-model="changePwd.confirm" :placeholder="t.profile.confirmPwd" autocomplete="new-password" class="field-input" />
                  <button type="button" class="toggle-btn" @click="showConfirm = !showConfirm"><component :is="showConfirm ? EyeOff : Eye" :size="14" /></button>
                </div>
              </div>

              <transition name="fade">
                <div v-if="changePwdMsg" :class="['msg-box', changePwdMsg.type === 'success' ? 'msg-success' : 'msg-error']">
                  {{ changePwdMsg.text }}
                </div>
              </transition>

              <button @click="submitChangePwd" :disabled="changePwdLoading || !changePwd.old || !changePwd.new || !changePwd.confirm" class="btn-submit">
                <Loader2 v-if="changePwdLoading" :size="15" class="animate-spin mr-2 inline" />
                {{ changePwdLoading ? t.profile.submitting : t.profile.submit }}
              </button>
            </div>

            <!-- ── 重置密码 ── -->
            <div v-else-if="activeTab === 'reset'" class="space-y-4">
              <p class="text-xs text-white/40 bg-white/5 rounded-xl p-3">通过邮箱验证码重置密码，无需输入旧密码</p>

              <div class="field-group">
                <label class="field-label">邮箱</label>
                <div class="field-wrap">
                  <AtSign :size="15" class="field-icon" />
                  <input type="email" v-model="resetPwd.email" placeholder="注册邮箱" autocomplete="off" readonly class="field-input" style="opacity:0.7;cursor:default" />
                </div>
              </div>

              <div class="field-group">
                <label class="field-label">邮箱验证码</label>
                <div class="field-wrap">
                  <KeyRound :size="15" class="field-icon" />
                  <input v-model="resetPwd.emailCode" placeholder="6 位验证码" maxlength="6" autocomplete="one-time-code" class="field-input" />
                  <button type="button" class="send-btn" :disabled="countdown > 0 || sendCodeLoading" @click="sendResetCode">
                    <Loader2 v-if="sendCodeLoading" :size="12" class="animate-spin mr-1 inline" />
                    {{ countdown > 0 ? `${countdown}s` : '发送验证码' }}
                  </button>
                </div>
              </div>

              <div class="field-group">
                <label class="field-label">新密码</label>
                <div class="field-wrap">
                  <Lock :size="15" class="field-icon" />
                  <input :type="showResetNew ? 'text' : 'password'" v-model="resetPwd.new" placeholder="至少 6 位" autocomplete="new-password" class="field-input" />
                  <button type="button" class="toggle-btn" @click="showResetNew = !showResetNew"><component :is="showResetNew ? EyeOff : Eye" :size="14" /></button>
                </div>
              </div>

              <div class="field-group">
                <label class="field-label">确认新密码</label>
                <div class="field-wrap">
                  <Lock :size="15" class="field-icon" />
                  <input :type="showResetConfirm ? 'text' : 'password'" v-model="resetPwd.confirm" placeholder="再次输入新密码" autocomplete="new-password" class="field-input" />
                  <button type="button" class="toggle-btn" @click="showResetConfirm = !showResetConfirm"><component :is="showResetConfirm ? EyeOff : Eye" :size="14" /></button>
                </div>
              </div>

              <transition name="fade">
                <div v-if="resetPwdMsg" :class="['msg-box', resetPwdMsg.type === 'success' ? 'msg-success' : 'msg-error']">
                  {{ resetPwdMsg.text }}
                </div>
              </transition>

              <button @click="submitResetPwd" :disabled="resetPwdLoading || !resetPwd.email || !resetPwd.emailCode || !resetPwd.new || !resetPwd.confirm" class="btn-submit">
                <Loader2 v-if="resetPwdLoading" :size="15" class="animate-spin mr-2 inline" />
                {{ resetPwdLoading ? '重置中...' : '确认重置' }}
              </button>
            </div>

          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped>
.field-group { display: flex; flex-direction: column; gap: 6px; }
.field-label { font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.1em; color: rgba(255,255,255,0.35); }
.field-wrap {
  display: flex; align-items: center;
  background: rgba(255,255,255,0.04);
  border: 1px solid rgba(255,255,255,0.09);
  border-radius: 12px; padding: 0 12px;
  transition: border-color 0.2s;
}
.field-wrap:focus-within { border-color: rgba(158,138,184,0.55); }
.field-icon { color: rgba(255,255,255,0.3); flex-shrink: 0; margin-right: 8px; }
.field-input {
  flex: 1; background: transparent; border: none; outline: none;
  color: rgba(255,255,255,0.9); font-size: 0.875rem; padding: 11px 0;
  min-width: 0;
}
.field-input::placeholder { color: rgba(255,255,255,0.2); }

/* Chrome 自动填充覆盖 */
.field-input:-webkit-autofill,
.field-input:-webkit-autofill:hover,
.field-input:-webkit-autofill:focus,
.field-input:-webkit-autofill:active {
  -webkit-box-shadow: 0 0 0 9999px rgba(36, 32, 52, 0.95) inset !important;
  box-shadow: 0 0 0 9999px rgba(36, 32, 52, 0.95) inset !important;
  -webkit-text-fill-color: rgba(255, 255, 255, 0.9) !important;
  transition: background-color 9999s 0s;
}
.toggle-btn { color: rgba(255,255,255,0.3); padding: 4px; transition: color 0.2s; flex-shrink: 0; }
.toggle-btn:hover { color: rgba(255,255,255,0.6); }

.send-btn {
  flex-shrink: 0; padding: 5px 10px; border-radius: 8px;
  font-size: 0.72rem; font-weight: 600;
  background: linear-gradient(135deg, #9e8ab8, #8ab4c8);
  color: white; white-space: nowrap; transition: all 0.2s;
}
.send-btn:disabled { opacity: 0.5; cursor: not-allowed; background: rgba(255,255,255,0.1); }

.btn-submit {
  width: 100%; padding: 12px; border-radius: 12px;
  font-size: 0.875rem; font-weight: 700; color: #fff;
  background: linear-gradient(135deg, #9e8ab8, #8ab4c8);
  box-shadow: 0 5px 18px rgba(158,138,184,0.38);
  transition: all 0.2s; display: flex; align-items: center; justify-content: center;
}
.btn-submit:hover:not(:disabled) { filter: brightness(1.1); transform: translateY(-1px); }
.btn-submit:disabled { opacity: 0.55; cursor: not-allowed; transform: none; }

.msg-box { border-radius: 10px; padding: 10px 14px; font-size: 0.8rem; }
.msg-success { background: rgba(16,185,129,0.12); border: 1px solid rgba(16,185,129,0.3); color: #34d399; }
.msg-error   { background: rgba(239,68,68,0.1); border: 1px solid rgba(239,68,68,0.25); color: #fc8181; }

.fade-enter-active, .fade-leave-active { transition: opacity 0.2s; }
.fade-enter-from, .fade-leave-to { opacity: 0; }
</style>
