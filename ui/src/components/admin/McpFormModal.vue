<script setup lang="ts">
/**
 * MCP 服务表单弹窗 — 单一职责架构
 * 每个 MCP 服务 = 一个原子 API 能力
 *
 * RestAPI:    Base URL + 路径 + 方法 + Query 参数列表
 * SSE:        URL + 请求头
 * StreamHTTP: URL + Method + 请求头 + Body 模板
 */
import { XCircle, Globe, Plus, Trash2 } from 'lucide-vue-next'
import { ref, watch } from 'vue'
import type { McpParam } from '@/types/mcp'

const props = defineProps<{
  visible: boolean; editing?: boolean; initialData?: any; saving?: boolean
}>()
const emit = defineEmits<{ close: []; save: [data: any] }>()

// ── 表单默认值 ─────────────────────────────────────────────────
const defaultForm = () => ({
  name: '', description: '', connectionType: 'RestApi', apiKey: '', docUrl: '',
})
const form    = ref(defaultForm())
const params  = ref<McpParam[]>([])

// RestAPI 专用
const restCfg = ref({ baseUrl: '', path: '', method: 'GET', headers: '' })
// SSE 专用
const sseCfg  = ref({ url: '', headers: '' })
// StreamHTTP 专用
const streamCfg = ref({ url: '', method: 'POST', headers: '' })
// streamBodyTemplate 独立 ref 避免 {{ }} 字面量问题
const streamBodyTpl = ref('')

// Script 常量（避免 Vue 模板解析 {{ }}）
const BODY_PLACEHOLDER = '{"query": "{{query}}", "output": "json"}'
const BODY_LABEL = 'Body 模板（用 {{变量名}} 作占位符，AI 自动填入）'

watch(() => props.visible, (val) => {
  if (!val) return
  const d = props.initialData
  if (d) {
    form.value = {
      name: d.name ?? '',
      description: d.description ?? '',
      connectionType: d.connectionType ?? 'RestApi',
      apiKey: d.apiKey ?? '',
      docUrl: d.docUrl ?? '',
    }
    const cfg = d.config ?? {}
    restCfg.value    = { baseUrl: cfg.baseUrl ?? '', path: cfg.path ?? '', method: cfg.method ?? 'GET', headers: JSON.stringify(cfg.headers ?? {}, null, 2) }
    sseCfg.value     = { url: cfg.url ?? '', headers: JSON.stringify(cfg.headers ?? {}, null, 2) }
    streamCfg.value  = { url: cfg.url ?? '', method: cfg.method ?? 'POST', headers: JSON.stringify(cfg.headers ?? {}, null, 2) }
    streamBodyTpl.value = cfg.bodyTemplate ?? ''
    params.value     = (cfg.params ?? []).map((p: McpParam) => ({ ...p }))
  } else {
    form.value = defaultForm()
    restCfg.value    = { baseUrl: '', path: '', method: 'GET', headers: '' }
    sseCfg.value     = { url: '', headers: '' }
    streamCfg.value  = { url: '', method: 'POST', headers: '' }
    streamBodyTpl.value = ''
    params.value     = []
  }
})

// ── 参数管理 ─────────────────────────────────────────────────
function addParam()         { params.value.push({ key: '', required: false, description: '', defaultValue: '' }) }
function removeParam(i: number) { params.value.splice(i, 1) }

function parseHeaders(raw: string): Record<string, string> {
  try { return JSON.parse(raw || '{}') } catch { return {} }
}

function buildConfig() {
  const ct = form.value.connectionType
  if (ct === 'RestApi') {
    return {
      baseUrl: restCfg.value.baseUrl,
      path:    restCfg.value.path,
      method:  restCfg.value.method,
      headers: parseHeaders(restCfg.value.headers),
      params:  params.value,
    }
  }
  if (ct === 'SSE') {
    return { url: sseCfg.value.url, headers: parseHeaders(sseCfg.value.headers) }
  }
  // StreamHTTP
  return {
    url:          streamCfg.value.url,
    method:       streamCfg.value.method,
    headers:      parseHeaders(streamCfg.value.headers),
    bodyTemplate: streamBodyTpl.value,
  }
}

function handleSave() {
  if (!form.value.name) return
  emit('save', { ...form.value, config: buildConfig() })
}
</script>

<template>
  <Teleport to="body">
    <Transition enter-active-class="transition duration-200" enter-from-class="opacity-0 scale-95"
                leave-active-class="transition duration-150" leave-to-class="opacity-0 scale-95">
      <div v-if="visible" class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
        <div class="glass-panel w-full max-w-2xl h-[80vh] overflow-hidden flex flex-col rounded-3xl shadow-2xl border border-white/10">

          <!-- 标题 -->
          <div class="p-5 border-b border-white/10 flex items-center justify-between shrink-0">
            <h2 class="text-lg font-bold text-[#8B5CF6] flex items-center gap-2">
              <Globe :size="20" />
              {{ editing ? '编辑 MCP 服务' : '新增 MCP 服务' }}
            </h2>
            <button @click="emit('close')" class="p-2 hover:bg-white/5 rounded-full text-white/40 hover:text-white transition-all">
              <XCircle :size="20" />
            </button>
          </div>

          <!-- 表单 -->
          <div class="flex-1 overflow-y-auto p-5 space-y-4 custom-scrollbar">

            <!-- 基础信息 -->
            <div class="grid grid-cols-2 gap-3">
              <div class="col-span-2">
                <label class="block text-[10px] font-bold text-white/40 uppercase tracking-widest mb-1.5">服务名称 *</label>
                <input v-model="form.name" type="text" placeholder="例如：查询客户信息（每个服务只做一件事）"
                  class="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-[#8B5CF6] transition-all" />
              </div>
            </div>

            <div>
              <label class="block text-[10px] font-bold text-white/40 uppercase tracking-widest mb-1.5">服务描述</label>
              <textarea v-model="form.description" rows="2" placeholder="简述该服务的数据范围，将作为 AI 的工具描述..."
                class="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-[#8B5CF6] transition-all resize-none" />
            </div>

            <div class="grid grid-cols-2 gap-3">
              <div>
                <label class="block text-[10px] font-bold text-white/40 uppercase tracking-widest mb-1.5">连接类型</label>
                <select v-model="form.connectionType"
                  class="w-full bg-[#0A0F1E] border border-white/10 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-[#8B5CF6]">
                  <option value="RestApi">RestAPI（HTTP 接口）</option>
                  <option value="SSE">SSE（服务器推送）</option>
                  <option value="StreamHTTP">StreamHTTP（流式 HTTP）</option>
                </select>
              </div>
              <div>
                <label class="block text-[10px] font-bold text-white/40 uppercase tracking-widest mb-1.5">API Key（可选）</label>
                <input v-model="form.apiKey" type="password" placeholder="Bearer Token 或留空"
                  class="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-[#8B5CF6] transition-all" />
              </div>
            </div>

            <!-- 分割线 -->
            <div class="flex items-center gap-3 py-1">
              <div class="flex-1 h-px bg-white/10"></div>
              <span :class="[
                'text-[11px] font-bold uppercase tracking-widest',
                form.connectionType === 'RestApi' ? 'text-[#8B5CF6]' :
                form.connectionType === 'SSE'     ? 'text-[#10B981]' : 'text-[#F59E0B]'
              ]">{{ form.connectionType }} 配置</span>
              <div class="flex-1 h-px bg-white/10"></div>
            </div>

            <!-- ══ RestAPI ══════════════════════════════════════════ -->
            <template v-if="form.connectionType === 'RestApi'">

              <div class="grid grid-cols-3 gap-3">
                <div class="col-span-2">
                  <label class="block text-[10px] font-bold text-white/40 uppercase tracking-widest mb-1.5">Base URL *</label>
                  <input v-model="restCfg.baseUrl" type="url" placeholder="http://192.168.186.152:8081/dwh-openapi"
                    class="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-[#8B5CF6] transition-all font-mono" />
                </div>
                <div>
                  <label class="block text-[10px] font-bold text-white/40 uppercase tracking-widest mb-1.5">HTTP 方法</label>
                  <select v-model="restCfg.method"
                    class="w-full bg-[#0A0F1E] border border-white/10 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-[#8B5CF6]">
                    <option>GET</option><option>POST</option><option>PUT</option><option>DELETE</option>
                  </select>
                </div>
              </div>

              <div>
                <label class="block text-[10px] font-bold text-white/40 uppercase tracking-widest mb-1.5">接口路径 *</label>
                <input v-model="restCfg.path" type="text" placeholder="/flow/query/customer"
                  class="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-[#8B5CF6] transition-all font-mono" />
              </div>

              <div>
                <label class="block text-[10px] font-bold text-white/40 uppercase tracking-widest mb-1.5">全局请求头（JSON，可选）</label>
                <textarea v-model="restCfg.headers" rows="2" placeholder='{"Authorization": "Bearer xxx"}'
                  class="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-[#8B5CF6] transition-all resize-none font-mono" />
              </div>

              <!-- 参数列表 -->
              <div>
                <div class="flex items-center justify-between mb-2">
                  <label class="text-[10px] font-bold text-white/40 uppercase tracking-widest">
                    参数列表
                    <span class="text-white/20 normal-case font-normal ml-1">（GET→Query String，POST→Body 字段）</span>
                  </label>
                  <button @click="addParam"
                    class="flex items-center gap-1 text-xs text-[#8B5CF6] hover:text-[#A78BFA] font-bold transition-colors">
                    <Plus :size="12" /> 添加参数
                  </button>
                </div>

                <div v-if="!params.length" class="text-center py-3 text-white/20 text-xs border border-dashed border-white/10 rounded-xl">
                  暂无参数，AI 将不携带任何参数调用此接口
                </div>

                <div v-for="(p, i) in params" :key="i" class="grid grid-cols-12 gap-2 mb-2 items-center">
                  <input v-model="p.key" placeholder="参数名" type="text"
                    class="col-span-3 bg-white/5 border border-white/10 rounded-lg px-2 py-1.5 text-xs text-white focus:outline-none focus:border-[#8B5CF6] font-mono" />
                  <input v-model="p.description" placeholder="参数说明（AI 理解用）" type="text"
                    class="col-span-5 bg-white/5 border border-white/10 rounded-lg px-2 py-1.5 text-xs text-white focus:outline-none focus:border-[#8B5CF6]" />
                  <input v-model="p.defaultValue" placeholder="默认值" type="text"
                    class="col-span-2 bg-white/5 border border-white/10 rounded-lg px-2 py-1.5 text-xs text-white focus:outline-none focus:border-[#8B5CF6]" />
                  <label class="col-span-1 flex items-center gap-1 cursor-pointer justify-center">
                    <input v-model="p.required" type="checkbox" class="accent-[#8B5CF6]" />
                    <span class="text-[9px] text-white/40">必填</span>
                  </label>
                  <button @click="removeParam(i)" class="col-span-1 flex justify-end p-1 text-red-400 hover:bg-red-400/10 rounded-lg transition-all">
                    <Trash2 :size="12" />
                  </button>
                </div>
              </div>

            </template>

            <!-- ══ SSE ═════════════════════════════════════════════ -->
            <template v-else-if="form.connectionType === 'SSE'">
              <div>
                <label class="block text-[10px] font-bold text-white/40 uppercase tracking-widest mb-1.5">SSE URL *</label>
                <input v-model="sseCfg.url" type="url" placeholder="http://example.com/events"
                  class="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-[#10B981] transition-all font-mono" />
              </div>
              <div>
                <label class="block text-[10px] font-bold text-white/40 uppercase tracking-widest mb-1.5">请求头（JSON，可选）</label>
                <textarea v-model="sseCfg.headers" rows="3" placeholder='{"Authorization": "Bearer xxx"}'
                  class="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-[#10B981] transition-all resize-none font-mono" />
              </div>
            </template>

            <!-- ══ StreamHTTP ════════════════════════════════════════ -->
            <template v-else>
              <div class="grid grid-cols-3 gap-3">
                <div class="col-span-2">
                  <label class="block text-[10px] font-bold text-white/40 uppercase tracking-widest mb-1.5">URL *</label>
                  <input v-model="streamCfg.url" type="url" placeholder="http://example.com/stream"
                    class="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-[#F59E0B] transition-all font-mono" />
                </div>
                <div>
                  <label class="block text-[10px] font-bold text-white/40 uppercase tracking-widest mb-1.5">方法</label>
                  <select v-model="streamCfg.method"
                    class="w-full bg-[#0A0F1E] border border-white/10 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-[#F59E0B]">
                    <option>POST</option><option>GET</option>
                  </select>
                </div>
              </div>
              <div>
                <label class="block text-[10px] font-bold text-white/40 uppercase tracking-widest mb-1.5">请求头（JSON，可选）</label>
                <textarea v-model="streamCfg.headers" rows="2" placeholder='{"Content-Type": "application/json"}'
                  class="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-[#F59E0B] transition-all resize-none font-mono" />
              </div>
              <div>
                <label class="block text-[10px] font-bold text-white/40 uppercase tracking-widest mb-1.5">{{ BODY_LABEL }}</label>
                <textarea v-model="streamBodyTpl" rows="3" :placeholder="BODY_PLACEHOLDER"
                  class="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-[#F59E0B] transition-all resize-none font-mono" />
              </div>
            </template>

          </div>

          <!-- 底部按钮 -->
          <div class="p-5 border-t border-white/10 flex gap-3 shrink-0">
            <button @click="emit('close')" class="flex-1 py-2.5 bg-white/5 text-white text-sm font-bold rounded-xl hover:bg-white/10 transition-all">取消</button>
            <button @click="handleSave" :disabled="!form.name || saving"
              class="flex-1 py-2.5 bg-[#8B5CF6] text-white text-sm font-bold rounded-xl hover:bg-[#7C3AED] transition-all disabled:opacity-50 shadow-lg shadow-purple-500/20">
              {{ saving ? '保存中...' : editing ? '保存修改' : '创建服务' }}
            </button>
          </div>

        </div>
      </div>
    </Transition>
  </Teleport>
</template>
