<script setup lang="ts">
/**
 * Markdown 渲染组件
 * 使用 marked 解析，DOMPurify 做 XSS 净化
 */
import { computed } from 'vue'
import { marked } from 'marked'
import DOMPurify from 'dompurify'

const props = defineProps<{ content: string }>()

// 配置 marked
const renderer = new marked.Renderer()

// 代码块：加语言 class，方便后续样式
renderer.code = ({ text, lang }: { text: string; lang?: string }) => {
  const langClass = lang ? ` language-${lang}` : ''
  const escaped = text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  return `<pre class="md-pre"><code class="md-code${langClass}">${escaped}</code></pre>`
}

// 行内代码
renderer.codespan = ({ text }: { text: string }) =>
  `<code class="md-inline-code">${text}</code>`

marked.setOptions({ renderer, breaks: true, gfm: true })

const html = computed(() => {
  if (!props.content) return ''
  const raw = marked.parse(props.content) as string
  return DOMPurify.sanitize(raw)
})
</script>

<template>
  <div class="md-body" v-html="html" />
</template>

<style scoped>
/* ── 基础排版 ────────────────────────── */
.md-body {
  line-height: 1.65;
  color: rgba(255, 255, 255, 0.88);
  font-size: 0.875rem;
  word-break: break-word;
}

/* ── 段落 ───────────────────────────── */
.md-body :deep(p) {
  margin: 0.35em 0;
}
.md-body :deep(p:first-child) { margin-top: 0; }
.md-body :deep(p:last-child)  { margin-bottom: 0; }

/* ── 标题 ───────────────────────────── */
.md-body :deep(h1),
.md-body :deep(h2),
.md-body :deep(h3),
.md-body :deep(h4) {
  font-weight: 700;
  margin: 0.75em 0 0.35em;
  color: #fff;
  line-height: 1.3;
}
.md-body :deep(h1) { font-size: 1.15em; border-bottom: 1px solid rgba(255,255,255,0.1); padding-bottom: 0.25em; }
.md-body :deep(h2) { font-size: 1.05em; }
.md-body :deep(h3) { font-size: 0.95em; color: rgba(255,255,255,0.8); }
.md-body :deep(h4) { font-size: 0.875em; color: rgba(255,255,255,0.65); }

/* ── 列表 ───────────────────────────── */
.md-body :deep(ul),
.md-body :deep(ol) {
  margin: 0.35em 0;
  padding-left: 1.4em;
}
.md-body :deep(li) {
  margin: 0.15em 0;
}
.md-body :deep(ul > li) { list-style: disc; }
.md-body :deep(ol > li) { list-style: decimal; }

/* ── 引用块 ─────────────────────────── */
.md-body :deep(blockquote) {
  margin: 0.5em 0;
  padding: 0.4em 0.8em;
  border-left: 3px solid rgba(0, 209, 255, 0.5);
  background: rgba(0, 209, 255, 0.05);
  border-radius: 0 8px 8px 0;
  color: rgba(255, 255, 255, 0.6);
}

/* ── 代码块 ─────────────────────────── */
.md-body :deep(.md-pre) {
  margin: 0.5em 0;
  padding: 0.75em 1em;
  background: rgba(0, 0, 0, 0.4);
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 10px;
  overflow-x: auto;
}
.md-body :deep(.md-code) {
  font-family: 'Cascadia Code', 'Fira Code', 'Consolas', monospace;
  font-size: 0.82em;
  line-height: 1.6;
  color: #7dd3fc;
  white-space: pre;
}

/* ── 行内代码 ────────────────────────── */
.md-body :deep(.md-inline-code) {
  font-family: 'Cascadia Code', 'Fira Code', 'Consolas', monospace;
  font-size: 0.82em;
  padding: 0.15em 0.4em;
  border-radius: 5px;
  background: rgba(139, 92, 246, 0.18);
  color: #c4b5fd;
  border: 1px solid rgba(139, 92, 246, 0.25);
}

/* ── 分割线 ─────────────────────────── */
.md-body :deep(hr) {
  border: none;
  border-top: 1px solid rgba(255, 255, 255, 0.12);
  margin: 0.75em 0;
}

/* ── 表格 ───────────────────────────── */
.md-body :deep(table) {
  width: 100%;
  border-collapse: collapse;
  margin: 0.5em 0;
  font-size: 0.82em;
}
.md-body :deep(th),
.md-body :deep(td) {
  padding: 0.35em 0.65em;
  border: 1px solid rgba(255, 255, 255, 0.12);
  text-align: left;
}
.md-body :deep(th) {
  background: rgba(255, 255, 255, 0.06);
  font-weight: 600;
  color: #fff;
}
.md-body :deep(tr:nth-child(even) td) {
  background: rgba(255, 255, 255, 0.02);
}

/* ── 强调 / 粗体 ─────────────────────── */
.md-body :deep(strong) { color: #fff; font-weight: 700; }
.md-body :deep(em)     { color: rgba(255,255,255,0.75); font-style: italic; }

/* ── 链接 ───────────────────────────── */
.md-body :deep(a) {
  color: #00D1FF;
  text-decoration: underline;
  text-underline-offset: 2px;
  opacity: 0.85;
  transition: opacity 0.15s;
}
.md-body :deep(a:hover) { opacity: 1; }
</style>
