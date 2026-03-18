<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { Eye, EyeOff, RefreshCw, Mail, Lock, User, AtSign, ShieldCheck, Loader2 } from 'lucide-vue-next'
import { useAuthStore } from '@/stores/auth'
import {
  getCaptchaApi, sendEmailCodeApi, registerApi
} from '@/api/auth'

const router = useRouter()
const authStore = useAuthStore()

// ── Tab 切换 ──────────────────────────────────────────────────
const activeTab = ref<'login' | 'register'>('login')

// ── 密码可见 ──────────────────────────────────────────────────
const showPassword = ref(false)
const showPassword2 = ref(false)

// ── 图形验证码 ────────────────────────────────────────────────
const captcha = reactive({ id: '', svg: '' })
const captchaLoading = ref(false)
async function refreshCaptcha() {
  captchaLoading.value = true
  try {
    const res = await getCaptchaApi()
    captcha.id = res.id
    captcha.svg = res.svg
  } finally {
    captchaLoading.value = false
  }
}
onMounted(refreshCaptcha)

// ── 邮箱验证码倒计时 ──────────────────────────────────────────
const emailCountdown = ref(0)
let countdownTimer: ReturnType<typeof setInterval> | null = null
const sendEmailLoading = ref(false)
const emailError = ref('')

async function sendEmailCode() {
  if (!regForm.email) { emailError.value = '请先填写邮箱'; return }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(regForm.email)) { emailError.value = '邮箱格式不正确'; return }
  emailError.value = ''
  sendEmailLoading.value = true
  try {
    await sendEmailCodeApi(regForm.email)
    emailCountdown.value = 60
    countdownTimer = setInterval(() => {
      emailCountdown.value--
      if (emailCountdown.value <= 0) {
        clearInterval(countdownTimer!)
        emailCountdown.value = 0
      }
    }, 1000)
  } catch (e: any) {
    emailError.value = e?.response?.data?.message ?? '发送失败'
  } finally {
    sendEmailLoading.value = false
  }
}

// ── 登录表单 ──────────────────────────────────────────────────
const loginForm = reactive({ username: '', password: '', captchaCode: '' })
const loginError = ref('')
const loginLoading = ref(false)

async function handleLogin() {
  if (!loginForm.username || !loginForm.password || !loginForm.captchaCode) {
    loginError.value = '请填写所有字段'
    return
  }
  loginError.value = ''
  loginLoading.value = true
  try {
    await authStore.login({
      username: loginForm.username,
      password: loginForm.password,
      captchaId: captcha.id,
      captchaCode: loginForm.captchaCode,
    })
    router.push('/')
  } catch (e: any) {
    loginError.value = e?.response?.data?.message ?? '登录失败，请检查账号密码'
    refreshCaptcha()
    loginForm.captchaCode = ''
  } finally {
    loginLoading.value = false
  }
}

// ── 注册表单 ──────────────────────────────────────────────────
const regForm = reactive({ username: '', email: '', password: '', confirmPassword: '', emailCode: '' })
const regError = ref('')
const regLoading = ref(false)
const regSuccess = ref(false)

async function handleRegister() {
  if (!regForm.username || !regForm.email || !regForm.password || !regForm.confirmPassword || !regForm.emailCode) {
    regError.value = '请填写所有字段'
    return
  }
  if (regForm.password !== regForm.confirmPassword) {
    regError.value = '两次密码不一致'
    return
  }
  if (regForm.password.length < 6) {
    regError.value = '密码至少 6 位'
    return
  }
  regError.value = ''
  regLoading.value = true
  try {
    await registerApi(regForm)
    regSuccess.value = true
    setTimeout(() => {
      activeTab.value = 'login'
      regSuccess.value = false
      loginForm.username = regForm.username
    }, 2000)
  } catch (e: any) {
    regError.value = e?.response?.data?.message ?? '注册失败，请稍后重试'
  } finally {
    regLoading.value = false
  }
}
</script>

<template>
  <div class="auth-root">
    <!-- ── 左侧品牌区 ────────────────────────────────────────── -->
    <div class="brand-panel">
      <div class="brand-glow" />
      <div class="brand-content">
        <div class="brand-logo">
          <svg width="48" height="48" viewBox="0 0 48 48" fill="none">
            <circle cx="24" cy="24" r="24" fill="url(#lg)"/>
            <path d="M16 24c0-4.4 3.6-8 8-8s8 3.6 8 8-3.6 8-8 8" stroke="white" stroke-width="2.5" stroke-linecap="round"/>
            <circle cx="24" cy="24" r="3" fill="white"/>
            <defs><linearGradient id="lg" x1="0" y1="0" x2="48" y2="48">
              <stop stop-color="#6366F1"/><stop offset="1" stop-color="#8B5CF6"/>
            </linearGradient></defs>
          </svg>
        </div>
        <h1 class="brand-title">Agent Center</h1>
        <p class="brand-sub">智能体协作平台</p>
        <div class="brand-features">
          <div v-for="f in ['多模型接入', 'MCP 工具调用', '流式对话输出', '智能体广场']" :key="f" class="brand-feature">
            <span class="brand-dot" />{{ f }}
          </div>
        </div>
      </div>
    </div>

    <!-- ── 右侧表单区 ─────────────────────────────────────────── -->
    <div class="form-panel">
      <div class="form-card">
        <!-- Tab 切换 -->
        <div class="tabs">
          <button :class="['tab', activeTab === 'login' && 'tab-active']" @click="activeTab = 'login'">登 录</button>
          <button :class="['tab', activeTab === 'register' && 'tab-active']" @click="activeTab = 'register'">注 册</button>
        </div>

        <!-- ── 登录表单 ── -->
        <Transition name="slide-fade" mode="out-in">
          <form v-if="activeTab === 'login'" key="login" @submit.prevent="handleLogin" class="form-body">
            <h2 class="form-title">欢迎回来</h2>

            <div class="field">
              <User :size="16" class="field-icon" />
              <input v-model="loginForm.username" placeholder="用户名" class="input" autocomplete="username" />
            </div>

            <div class="field">
              <Lock :size="16" class="field-icon" />
              <input v-model="loginForm.password" :type="showPassword ? 'text' : 'password'"
                placeholder="密码" class="input" autocomplete="current-password" />
              <button type="button" class="toggle-eye" @click="showPassword = !showPassword">
                <component :is="showPassword ? EyeOff : Eye" :size="15" />
              </button>
            </div>

            <!-- 图形验证码 -->
            <div class="field captcha-field">
              <ShieldCheck :size="16" class="field-icon" />
              <input v-model="loginForm.captchaCode" placeholder="图形验证码" class="input captcha-input" maxlength="6" />
              <button type="button" class="captcha-img" @click="refreshCaptcha" :disabled="captchaLoading" title="点击刷新">
                <span v-if="captchaLoading" class="flex items-center justify-center">
                  <Loader2 :size="20" class="animate-spin text-white/40" />
                </span>
                <span v-else v-html="captcha.svg" class="captcha-svg" />
              </button>
            </div>

            <p v-if="loginError" class="error-msg">{{ loginError }}</p>

            <button type="submit" class="btn-primary" :disabled="loginLoading">
              <Loader2 v-if="loginLoading" :size="16" class="animate-spin mr-2" />
              {{ loginLoading ? '登录中...' : '登 录' }}
            </button>

            <p class="switch-tip">还没有账号？<button type="button" class="link" @click="activeTab = 'register'">立即注册</button></p>
          </form>

          <!-- ── 注册表单 ── -->
          <form v-else key="register" @submit.prevent="handleRegister" class="form-body">
            <h2 class="form-title">创建账号</h2>

            <!-- 注册成功提示 -->
            <div v-if="regSuccess" class="success-box">
              ✅ 注册成功！正在跳转到登录页...
            </div>

            <template v-else>
              <div class="field">
                <User :size="16" class="field-icon" />
                <input v-model="regForm.username" placeholder="用户名（2-20位字符）" class="input" autocomplete="username" />
              </div>

              <div class="field">
                <AtSign :size="16" class="field-icon" />
                <input v-model="regForm.email" type="email" placeholder="邮箱" class="input" autocomplete="email" />
              </div>

              <div class="field">
                <Lock :size="16" class="field-icon" />
                <input v-model="regForm.password" :type="showPassword ? 'text' : 'password'"
                  placeholder="密码（至少 6 位）" class="input" autocomplete="new-password" />
                <button type="button" class="toggle-eye" @click="showPassword = !showPassword">
                  <component :is="showPassword ? EyeOff : Eye" :size="15" />
                </button>
              </div>

              <div class="field">
                <Lock :size="16" class="field-icon" />
                <input v-model="regForm.confirmPassword" :type="showPassword2 ? 'text' : 'password'"
                  placeholder="确认密码" class="input" autocomplete="new-password" />
                <button type="button" class="toggle-eye" @click="showPassword2 = !showPassword2">
                  <component :is="showPassword2 ? EyeOff : Eye" :size="15" />
                </button>
              </div>

              <!-- 邮箱验证码 -->
              <div class="field">
                <Mail :size="16" class="field-icon" />
                <input v-model="regForm.emailCode" placeholder="邮箱验证码" class="input email-code-input" maxlength="6" />
                <button type="button" class="send-code-btn"
                  :disabled="emailCountdown > 0 || sendEmailLoading"
                  @click="sendEmailCode">
                  <Loader2 v-if="sendEmailLoading" :size="13" class="animate-spin mr-1" />
                  {{ emailCountdown > 0 ? `${emailCountdown}s` : '发送验证码' }}
                </button>
              </div>
              <p v-if="emailError" class="error-msg">{{ emailError }}</p>

              <p v-if="regError" class="error-msg">{{ regError }}</p>

              <button type="submit" class="btn-primary" :disabled="regLoading">
                <Loader2 v-if="regLoading" :size="16" class="animate-spin mr-2" />
                {{ regLoading ? '注册中...' : '注 册' }}
              </button>

              <p class="switch-tip">已有账号？<button type="button" class="link" @click="activeTab = 'login'">立即登录</button></p>
            </template>
          </form>
        </Transition>
      </div>
    </div>
  </div>
</template>

<style scoped>
/* ── 布局 ─────────────────────────────────────────────────── */
.auth-root {
  min-height: 100vh;
  display: flex;
  background: linear-gradient(145deg, #1a1828 0%, #1c2030 100%);
  overflow: hidden;
}

/* ── 左侧品牌区 ──────────────────────────────────────────── */
.brand-panel {
  display: none;
  position: relative;
  width: 42%;
  background: linear-gradient(145deg, #1e1c30 0%, #22203a 50%, #1c2234 100%);
  overflow: hidden;
}
@media (min-width: 900px) { .brand-panel { display: flex; align-items: center; justify-content: center; } }

.brand-glow {
  position: absolute;
  inset: 0;
  background:
    radial-gradient(ellipse 60% 50% at 30% 40%, rgba(158,138,184,0.25) 0%, transparent 70%),
    radial-gradient(ellipse 50% 40% at 70% 70%, rgba(138,180,200,0.18) 0%, transparent 70%);
}
.brand-content {
  position: relative;
  z-index: 1;
  text-align: center;
  padding: 40px;
}
.brand-logo {
  margin-bottom: 20px;
  display: flex;
  justify-content: center;
}
.brand-title {
  font-size: 2rem;
  font-weight: 800;
  color: #fff;
  margin: 0 0 8px;
  letter-spacing: -0.02em;
}
.brand-sub {
  color: rgba(255,255,255,0.45);
  font-size: 0.9rem;
  margin: 0 0 36px;
}
.brand-features {
  display: flex;
  flex-direction: column;
  gap: 12px;
  align-items: flex-start;
  display: inline-flex;
}
.brand-feature {
  display: flex;
  align-items: center;
  gap: 10px;
  color: rgba(255,255,255,0.65);
  font-size: 0.875rem;
}
.brand-dot { width: 6px; height: 6px; border-radius: 50%; background: #b4a8cc; flex-shrink: 0; }

/* ── 右侧表单区 ──────────────────────────────────────────── */
.form-panel {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 24px;
  background: linear-gradient(145deg, #1a1828 0%, #1c2030 100%);
}
.form-card {
  width: 100%;
  max-width: 420px;
  background: rgba(36,32,52,0.75);
  border: 1px solid rgba(200,188,216,0.12);
  border-radius: 24px;
  padding: 32px;
  box-shadow: 0 25px 60px rgba(0,0,0,0.35), inset 0 1px 0 rgba(255,255,255,0.07);
  backdrop-filter: blur(28px) saturate(140%);
}

/* ── Tab ─────────────────────────────────────────────────── */
.tabs {
  display: flex;
  gap: 4px;
  background: rgba(255,255,255,0.04);
  border-radius: 12px;
  padding: 4px;
  margin-bottom: 28px;
}
.tab {
  flex: 1;
  padding: 9px 12px;
  border-radius: 9px;
  font-size: 0.875rem;
  font-weight: 600;
  color: rgba(255,255,255,0.35);
  transition: all 0.2s;
  letter-spacing: 0.04em;
}
.tab-active {
  background: linear-gradient(135deg, #9e8ab8, #8ab4c8);
  color: #fff;
  box-shadow: 0 4px 12px rgba(158,138,184,0.35);
}

/* ── 表单 ────────────────────────────────────────────────── */
.form-title {
  font-size: 1.25rem;
  font-weight: 700;
  color: #fff;
  margin: 0 0 24px;
}
.form-body {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.field {
  position: relative;
  display: flex;
  align-items: center;
  background: rgba(255,255,255,0.04);
  border: 1px solid rgba(255,255,255,0.08);
  border-radius: 12px;
  padding: 0 14px;
  transition: border-color 0.2s;
}
.field:focus-within { border-color: rgba(158,138,184,0.55); }
.field-icon { color: rgba(255,255,255,0.3); flex-shrink: 0; margin-right: 10px; }

.input {
  flex: 1;
  background: transparent;
  border: none;
  outline: none;
  color: rgba(255,255,255,0.9);
  font-size: 0.875rem;
  padding: 12px 0;
  min-width: 0;
}
.input::placeholder { color: rgba(255,255,255,0.2); }

/* ── Chrome 自动填充覆盖（防止白色背景盖住深色主题）── */
.input:-webkit-autofill,
.input:-webkit-autofill:hover,
.input:-webkit-autofill:focus,
.input:-webkit-autofill:active {
  /* 用超大 inset box-shadow 遮住浏览器强制的白色背景 */
  -webkit-box-shadow: 0 0 0 9999px rgba(36, 32, 52, 0.95) inset !important;
  box-shadow: 0 0 0 9999px rgba(36, 32, 52, 0.95) inset !important;
  -webkit-text-fill-color: rgba(255, 255, 255, 0.9) !important;
  caret-color: #F59E0B;
  transition: background-color 9999s 0s; /* 延迟覆盖背景色动画 */
}

.toggle-eye {
  color: rgba(255,255,255,0.3);
  padding: 4px;
  transition: color 0.2s;
  flex-shrink: 0;
}
.toggle-eye:hover { color: rgba(255,255,255,0.6); }

/* 图形验证码 */
.captcha-field { gap: 0; }
.captcha-input { flex: 1; }
.captcha-img {
  flex-shrink: 0;
  width: 110px;
  height: 38px;
  border-left: 1px solid rgba(255,255,255,0.08);
  border-radius: 0 10px 10px 0;
  overflow: hidden;
  background: #eee8f4;   /* 与 svg-captcha 背景一致，浅薰衣草 */
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: opacity 0.2s;
}
.captcha-img:hover { opacity: 0.8; }
.captcha-svg { display: flex; align-items: center; }
.captcha-svg :deep(svg) { width: 108px; height: 38px; display: block; }

/* 邮箱验证码发送按钮 */
.email-code-input { flex: 1; }
.send-code-btn {
  flex-shrink: 0;
  padding: 6px 12px;
  border-radius: 8px;
  font-size: 0.75rem;
  font-weight: 600;
  background: linear-gradient(135deg, #9e8ab8, #8ab4c8);
  color: white;
  transition: all 0.2s;
  white-space: nowrap;
  display: flex;
  align-items: center;
}
.send-code-btn:hover:not(:disabled) { filter: brightness(1.1); }
.send-code-btn:disabled { opacity: 0.5; cursor: not-allowed; background: rgba(255,255,255,0.1); }

/* 按钮 */
.btn-primary {
  width: 100%;
  padding: 13px;
  border-radius: 12px;
  font-size: 0.9rem;
  font-weight: 700;
  letter-spacing: 0.05em;
  color: #fff;
  background: linear-gradient(135deg, #9e8ab8 0%, #8ab4c8 100%);
  box-shadow: 0 6px 20px rgba(158,138,184,0.4);
  transition: all 0.2s;
  margin-top: 6px;
  display: flex;
  align-items: center;
  justify-content: center;
}
.btn-primary:hover:not(:disabled) { filter: brightness(1.1); transform: translateY(-1px); }
.btn-primary:disabled { opacity: 0.6; cursor: not-allowed; transform: none; }

/* 提示 */
.error-msg {
  font-size: 0.8rem;
  color: #F87171;
  margin: -4px 0;
  display: flex;
  align-items: center;
  gap: 4px;
}
.switch-tip {
  text-align: center;
  font-size: 0.8rem;
  color: rgba(255,255,255,0.35);
  margin-top: 2px;
}
.link {
  color: #b8a8cc;
  font-weight: 600;
  transition: color 0.2s;
}
.link:hover { color: #9e8ab8; }

.success-box {
  background: rgba(16,185,129,0.12);
  border: 1px solid rgba(16,185,129,0.3);
  border-radius: 12px;
  padding: 16px;
  color: #10B981;
  font-size: 0.875rem;
  text-align: center;
}

/* ── 切换动画 ────────────────────────────────────────────── */
.slide-fade-enter-active, .slide-fade-leave-active {
  transition: all 0.25s ease;
}
.slide-fade-enter-from { opacity: 0; transform: translateX(16px); }
.slide-fade-leave-to   { opacity: 0; transform: translateX(-16px); }
</style>
