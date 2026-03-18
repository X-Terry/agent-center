<script setup lang="ts">
/**
 * HighlightTextarea —— 支持 @xxx 高亮的透明文本域
 *
 * 原理（幕帘层）：
 *   - 底层 div（.ht-backdrop）负责渲染带高亮色的 HTML
 *   - 顶层 textarea（.ht-textarea）完全透明，接收用户输入
 *   - 两层完全对齐，字体/行高/内边距一致，视觉叠加
 *   - @xxx 被渲染为紫色徽章（不影响实际文本值）
 */
import { ref, computed, watch, nextTick } from 'vue'

const props = defineProps<{
  modelValue: string
  placeholder?: string
  rows?: number
  /** 用于高亮的已知工具名列表（可选，未提供则高亮所有 @单词） */
  knownNames?: string[]
}>()

const emit = defineEmits<{ 'update:modelValue': [value: string] }>()

const textareaRef = ref<HTMLTextAreaElement | null>(null)
const backdropRef = ref<HTMLDivElement | null>(null)

// ── 同步滚动 ─────────────────────────────────────────────────
function syncScroll() {
  if (backdropRef.value && textareaRef.value) {
    backdropRef.value.scrollTop  = textareaRef.value.scrollTop
    backdropRef.value.scrollLeft = textareaRef.value.scrollLeft
  }
}

// ── 高亮渲染 ─────────────────────────────────────────────────
const highlightedHtml = computed(() => {
  // 转义 HTML 特殊字符，防止 XSS
  const escaped = props.modelValue
    .replace(/&/g, '&amp;')
    .replace(/</g,  '&lt;')
    .replace(/>/g,  '&gt;')

  // 替换 @xxx（中英文数字下划线）为高亮 span
  return escaped.replace(/@([\w\u4e00-\u9fa5\-]+)/g, (_, name) => {
    return `<mark class="ht-mark">@${name}</mark>`
  })
    // 转换换行为 <br>，末尾加空格保证高度一致
    .replace(/\n/g, '<br>')
    + '&nbsp;'
})

// ── 公开方法供父组件插入文本 ──────────────────────────────────
function insertAtCursor(text: string) {
  const el = textareaRef.value
  if (!el) { emit('update:modelValue', props.modelValue + text); return }
  const start = el.selectionStart ?? props.modelValue.length
  const end   = el.selectionEnd   ?? props.modelValue.length
  const newVal = props.modelValue.slice(0, start) + text + props.modelValue.slice(end)
  emit('update:modelValue', newVal)
  el.focus()
  const newPos = start + text.length
  nextTick(() => el.setSelectionRange(newPos, newPos))
}

defineExpose({ insertAtCursor, textareaRef })

// ── @xxx 原子删除 ─────────────────────────────────────────────
/**
 * 返回光标周围的 @xxx token 范围，光标在 token 内或紧随其后均命中
 */
function getTokenAround(value: string, pos: number): { start: number; end: number } | null {
  // 向左扫描：允许跨过 word 字符直到遇到 @
  let left = pos
  while (left > 0 && /[\w\u4e00-\u9fa5\-]/.test(value[left - 1] ?? '')) left--
  if (left === 0 || value[left - 1] !== '@') {
    // 光标在 @ 之后紧邻（右侧无 word 字符）时也要命中
    if (pos > 0 && value[pos - 1] === '@') {
      // 仅 @ 本身，没有名称，不处理
      return null
    }
    return null
  }
  left-- // 把 @ 包含进来

  // 向右扫描到 token 结尾
  let right = pos
  while (right < value.length && /[\w\u4e00-\u9fa5\-]/.test(value[right] ?? '')) right++

  if (right === left + 1) return null // 只有 @，没有名称
  return { start: left, end: right }
}

function handleKeydown(e: KeyboardEvent) {
  const el = textareaRef.value
  if (!el) return

  // 有选区时放行，让浏览器默认处理
  if (el.selectionStart !== el.selectionEnd) return

  const pos = el.selectionStart!
  const value = props.modelValue

  if (e.key === 'Backspace') {
    // 光标在 @xxx 内或紧随其后
    const token = getTokenAround(value, pos)
    if (token) {
      e.preventDefault()
      const newVal = value.slice(0, token.start) + value.slice(token.end)
      emit('update:modelValue', newVal)
      nextTick(() => el.setSelectionRange(token.start, token.start))
    }
  } else if (e.key === 'Delete') {
    // 光标在 @xxx 之前或内部
    const afterCursor = value.slice(pos)
    const m = afterCursor.match(/^@[\w\u4e00-\u9fa5\-]+/)
    if (m) {
      e.preventDefault()
      const end = pos + m[0].length
      const newVal = value.slice(0, pos) + value.slice(end)
      emit('update:modelValue', newVal)
      nextTick(() => el.setSelectionRange(pos, pos))
    } else {
      // 光标在 token 内部，也整体删除
      const token = getTokenAround(value, pos)
      if (token) {
        e.preventDefault()
        const newVal = value.slice(0, token.start) + value.slice(token.end)
        emit('update:modelValue', newVal)
        nextTick(() => el.setSelectionRange(token.start, token.start))
      }
    }
  }
}
</script>

<template>
  <div class="ht-root">
    <!-- 底层：高亮渲染层 -->
    <div
      ref="backdropRef"
      class="ht-backdrop"
      aria-hidden="true"
      v-html="highlightedHtml"
    />
    <!-- 顶层：透明真实 textarea -->
    <textarea
      ref="textareaRef"
      class="ht-textarea"
      :value="modelValue"
      :placeholder="placeholder"
      :rows="rows ?? 7"
      @input="emit('update:modelValue', ($event.target as HTMLTextAreaElement).value)"
      @scroll="syncScroll"
      @keydown="handleKeydown"
    />
  </div>
</template>

<style scoped>
/* ── 容器：相对定位，撑满父元素宽度 ──────────────────────── */
.ht-root {
  position: relative;
  width: 100%;
  border-radius: 0.75rem;
  overflow: hidden;
  border: 1px solid rgba(255, 255, 255, 0.1);
  transition: border-color 0.2s, background 0.2s;
  background: var(--ht-bg, #080D1A);
}
.ht-root:focus-within {
  border-color: #F59E0B;
}

/* ── 共享字体 / 行高 / 内边距 ─────────────────────────────── */
.ht-backdrop,
.ht-textarea {
  font-family: ui-monospace, 'Cascadia Code', 'Consolas', monospace;
  font-size: 0.875rem;   /* text-sm = 14px */
  line-height: 1.625;    /* leading-relaxed */
  padding: 0.75rem 1rem; /* py-3 px-4 */
  letter-spacing: 0;
  word-break: break-word;
  white-space: pre-wrap;
  overflow-wrap: break-word;
  box-sizing: border-box;
  width: 100%;
}

/* ── 底层渲染层 ─────────────────────────────────────────────── */
.ht-backdrop {
  position: absolute;
  inset: 0;
  color: transparent;  /* 文字透明，只显示 mark 颜色 */
  overflow: hidden;
  pointer-events: none;
  min-height: 100%;
  z-index: 1;
}

/* @xxx 高亮徽章 —— 只显示背景色，文字由透明 textarea 层负责 */
.ht-backdrop :deep(.ht-mark) {
  background: rgba(139, 92, 246, 0.25);
  color: transparent;          /* 文字透明，消除与 textarea 的文字重影 */
  border-radius: 4px;
  padding: 0 3px;
  border: 1px solid rgba(139, 92, 246, 0.45);
}

/* ── 顶层透明 textarea ──────────────────────────────────────── */
.ht-textarea {
  position: relative;
  z-index: 2;
  background: transparent;
  color: var(--ht-text, rgba(255, 255, 255, 0.88));
  border: none;
  outline: none;
  resize: none;
  caret-color: #F59E0B;
  display: block;
}
.ht-textarea::placeholder {
  color: var(--ht-placeholder, rgba(255, 255, 255, 0.2));
}
/* 选中高亮半透明，让底层 mark 透过来 */
.ht-textarea::selection {
  background: rgba(245, 158, 11, 0.3);
}
</style>
