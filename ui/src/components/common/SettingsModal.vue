<script setup lang="ts">
/**
 * SettingsModal —— 基础设置弹窗
 * 包含：语言切换（中/英）、外观主题（深色/浅色）
 */
import { XCircle, Globe, Palette, Moon, Sun, Check } from 'lucide-vue-next'
import { useSettingsStore } from '@/stores/settings'
import { useI18n } from '@/i18n/useI18n'

defineProps<{ visible: boolean }>()
const emit = defineEmits<{ close: [] }>()

const settings = useSettingsStore()
const { t } = useI18n()
</script>

<template>
  <Teleport to="body">
    <Transition enter-active-class="transition duration-200" enter-from-class="opacity-0 scale-95"
      leave-active-class="transition duration-150" leave-to-class="opacity-0 scale-95">
      <div v-if="visible" class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
        <div class="glass-panel w-full max-w-sm rounded-3xl shadow-2xl border border-white/10 overflow-hidden">

          <!-- 标题栏 -->
          <div class="p-5 border-b border-white/10 flex items-center justify-between">
            <h2 class="text-base font-bold text-white flex items-center gap-2">
              <div class="w-7 h-7 rounded-lg bg-gradient-to-br from-[#9e8ab8] to-[#8ab4c8] flex items-center justify-center">
                <Palette :size="14" class="text-white" />
              </div>
              {{ t.settings.title }}
            </h2>
            <button @click="emit('close')" class="p-2 hover:bg-white/5 rounded-full text-white/40 hover:text-white transition-all">
              <XCircle :size="20" />
            </button>
          </div>

          <div class="p-5 space-y-6">

            <!-- 语言设置 -->
            <div class="space-y-3">
              <div class="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-white/35">
                <Globe :size="13" /> {{ t.settings.language }}
              </div>
              <div class="grid grid-cols-2 gap-2">
                <button
                  v-for="l in [
                    { key: 'zh', label: t.settings.zhLabel, sub: t.settings.zhSub },
                    { key: 'en', label: t.settings.enLabel, sub: t.settings.enSub },
                  ]"
                  :key="l.key"
                  @click="settings.setLanguage(l.key as any)"
                  :class="['option-btn', settings.language === l.key ? 'option-active' : 'option-idle']"
                >
                  <span class="font-bold text-sm">{{ l.label }}</span>
                  <span class="text-[10px] opacity-60">{{ l.sub }}</span>
                  <Check v-if="settings.language === l.key" :size="12" class="ml-auto opacity-80" />
                </button>
              </div>
            </div>

            <!-- 分隔线 -->
            <div class="h-px bg-white/8" />

            <!-- 主题设置 -->
            <div class="space-y-3">
              <div class="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-white/35">
                <Palette :size="13" /> {{ t.settings.appearance }}
              </div>
              <div class="grid grid-cols-2 gap-2">
                <!-- 深色 -->
                <button
                  @click="settings.setTheme('dark')"
                  :class="['option-btn', settings.theme === 'dark' ? 'option-active' : 'option-idle']"
                >
                  <Moon :size="16" class="mb-0.5" />
                  <span class="font-bold text-sm">{{ t.settings.dark }}</span>
                  <span class="text-[10px] opacity-60">{{ t.settings.darkSub }}</span>
                  <Check v-if="settings.theme === 'dark'" :size="12" class="ml-auto opacity-80" />
                </button>
                <!-- 浅色 -->
                <button
                  @click="settings.setTheme('light')"
                  :class="['option-btn', settings.theme === 'light' ? 'option-active' : 'option-idle']"
                >
                  <Sun :size="16" class="mb-0.5" />
                  <span class="font-bold text-sm">{{ t.settings.light }}</span>
                  <span class="text-[10px] opacity-60">{{ t.settings.lightSub }}</span>
                  <Check v-if="settings.theme === 'light'" :size="12" class="ml-auto opacity-80" />
                </button>
              </div>

              <!-- 主题预览条 -->
              <div class="rounded-xl overflow-hidden h-12 flex transition-all duration-500 mt-1"
                :style="settings.theme === 'light'
                  ? 'background:linear-gradient(135deg,#f0ecf5,#e4e8f0);border:1px solid rgba(155,130,185,0.2)'
                  : 'background:linear-gradient(135deg,#1a1828,#1c2030);border:1px solid rgba(255,255,255,0.08)'">
                <div class="flex-1 flex items-center px-3 gap-2">
                  <div class="w-5 h-5 rounded-full flex-shrink-0"
                    :style="settings.theme === 'light' ? 'background:rgba(158,138,184,0.50)' : 'background:rgba(158,138,184,0.40)'" />
                  <div class="space-y-1 flex-1">
                    <div class="h-1.5 rounded-full w-3/4"
                      :style="settings.theme === 'light' ? 'background:rgba(40,34,60,0.30)' : 'background:rgba(255,255,255,0.30)'" />
                    <div class="h-1.5 rounded-full w-1/2"
                      :style="settings.theme === 'light' ? 'background:rgba(40,34,60,0.15)' : 'background:rgba(255,255,255,0.15)'" />
                  </div>
                  <div class="text-[9px] font-bold"
                    :style="settings.theme === 'light' ? 'color:rgba(40,34,60,0.55)' : 'color:rgba(255,255,255,0.55)'">
                    {{ settings.theme === 'light' ? t.settings.previewLight : t.settings.previewDark }}
                  </div>
                </div>
              </div>
            </div>

          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped>
.option-btn {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 10px 12px;
  border-radius: 12px;
  border: 1px solid transparent;
  transition: all 0.2s ease;
  font-size: 0.8rem;
}
.option-idle {
  background: rgba(255,255,255,0.04);
  border-color: rgba(255,255,255,0.08);
  color: rgba(255,255,255,0.55);
}
.option-idle:hover {
  background: rgba(255,255,255,0.07);
  border-color: rgba(158,138,184,0.25);
  color: rgba(255,255,255,0.80);
}
.option-active {
  background: linear-gradient(135deg, rgba(158,138,184,0.22), rgba(138,180,200,0.15));
  border-color: rgba(158,138,184,0.45);
  color: #c8b8d8;
  box-shadow: 0 2px 12px rgba(158,138,184,0.20);
}
</style>
