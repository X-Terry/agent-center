import { computed } from 'vue'
import { useSettingsStore } from '@/stores/settings'
import { messages } from './messages'

export function useI18n() {
  const settings = useSettingsStore()
  const t = computed(() => messages[settings.language])
  return { t }
}
