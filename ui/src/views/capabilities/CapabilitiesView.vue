<script setup lang="ts">
/**
 * 能力中心 - 技能库（业务用户自主增删改查）+ MCP 只读展示（系统级，来自后台管理）
 *
 * 设计目标：
 *   - 技能：由业务用户自己编排，未来可根据权限隔离显示各自的技能
 *   - MCP 服务：开发者在后台管理中维护，此处只读展示，供技能调用时参考
 */
import { ref, onMounted } from 'vue'
import { Zap, Globe, Plus, Pencil, Trash2, ExternalLink } from 'lucide-vue-next'
import { useSkillStore } from '@/stores/skill'
import { useMcpStore } from '@/stores/mcp'
import SkillFormModal from '@/components/admin/SkillFormModal.vue'
import ConfirmDialog from '@/components/common/ConfirmDialog.vue'

const skillStore = useSkillStore()
const mcpStore = useMcpStore()

const showModal = ref(false)
const editingSkill = ref<any>(null)
const deleteTarget = ref<any>(null)
const saving = ref(false)

onMounted(() => {
  skillStore.fetchSkills()
  mcpStore.fetchMcpServices()
})

function openCreate() {
  editingSkill.value = null
  showModal.value = true
}
function openEdit(skill: any) {
  editingSkill.value = { ...skill }
  showModal.value = true
}
async function handleSave(data: any) {
  saving.value = true
  try {
    if (editingSkill.value?.id) {
      await skillStore.editSkill(editingSkill.value.id, data)
    } else {
      await skillStore.addSkill(data)
    }
    showModal.value = false
  } finally {
    saving.value = false
  }
}
async function handleDelete() {
  if (!deleteTarget.value) return
  await skillStore.removeSkill(deleteTarget.value.id)
  deleteTarget.value = null
}
</script>

<template>
  <div class="grid grid-cols-1 lg:grid-cols-12 gap-8 h-full">

    <!-- ── 技能库（业务用户管理）─────────────────────────────────── -->
    <div class="lg:col-span-7 flex flex-col space-y-5 overflow-hidden">
      <div class="flex items-center justify-between">
        <div>
          <h3 class="text-xl font-bold flex items-center gap-2">
            <Zap :size="20" class="text-[#F59E0B]" />
            技能库
            <span class="text-xs font-normal text-white/30">({{ skillStore.skills.length }})</span>
          </h3>
          <p class="text-[10px] text-white/40 mt-0.5 uppercase tracking-widest">由业务用户自主编排</p>
        </div>
        <button
          @click="openCreate"
          class="flex items-center gap-1.5 px-3 py-1.5 bg-[#F59E0B]/20 text-[#F59E0B] rounded-lg hover:bg-[#F59E0B]/30 transition-all text-xs font-bold"
        >
          <Plus :size="14" /> 新建技能
        </button>
      </div>

      <!-- 技能列表 -->
      <div class="flex-1 overflow-y-auto pr-1 space-y-2.5 custom-scrollbar">
        <div v-if="skillStore.loading" class="text-center py-8 text-white/30 text-sm">加载中...</div>
        <div v-else-if="!skillStore.skills.length" class="text-center py-10 text-white/30 text-sm border border-dashed border-white/10 rounded-2xl">
          暂无技能，点击「新建技能」创建第一个
        </div>
        <div
          v-for="skill in skillStore.skills"
          :key="skill.id"
          class="glass-card p-4 rounded-xl flex items-start gap-3 group"
        >
          <div class="w-9 h-9 rounded-xl flex items-center justify-center bg-[#F59E0B]/10 border border-[#F59E0B]/20 shrink-0 mt-0.5">
            <Zap :size="16" class="text-[#F59E0B]" />
          </div>
          <div class="flex-1 min-w-0">
            <div class="flex items-center gap-2 mb-0.5">
              <p class="font-bold text-sm truncate">{{ skill.name }}</p>
              <span class="text-[10px] px-2 py-0.5 rounded-full bg-white/5 text-white/40 shrink-0">{{ skill.category }}</span>
            </div>
            <p class="text-xs text-white/50 line-clamp-2">{{ skill.description || '暂无描述' }}</p>
            <a v-if="skill.docUrl" :href="skill.docUrl" target="_blank" class="inline-flex items-center gap-1 text-[10px] text-[#00D1FF]/60 hover:text-[#00D1FF] mt-1.5 transition-colors">
              <ExternalLink :size="10" /> 查看文档
            </a>
          </div>
          <!-- 操作按钮（悬浮显示） -->
          <div class="flex gap-1 opacity-0 group-hover:opacity-100 transition-all shrink-0">
            <button @click="openEdit(skill)" class="p-1.5 text-[#00D1FF] hover:bg-[#00D1FF]/10 rounded-lg transition-all">
              <Pencil :size="13" />
            </button>
            <button @click="deleteTarget = skill" class="p-1.5 text-red-400 hover:bg-red-400/10 rounded-lg transition-all">
              <Trash2 :size="13" />
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- ── MCP 服务（系统级，只读）─────────────────────────────────── -->
    <div class="lg:col-span-5 flex flex-col space-y-5 overflow-hidden">
      <div>
        <h3 class="text-xl font-bold flex items-center gap-2">
          <Globe :size="20" class="text-[#8B5CF6]" />
          MCP 服务
          <span class="text-xs font-normal text-white/30">({{ mcpStore.mcpServices.length }})</span>
        </h3>
        <p class="text-[10px] text-white/40 mt-0.5 uppercase tracking-widest">由开发者维护，服务于技能调用</p>
      </div>

      <!-- MCP 列表（只读） -->
      <div class="flex-1 overflow-y-auto pr-1 space-y-2.5 custom-scrollbar">
        <div v-if="mcpStore.loading" class="text-center py-8 text-white/30 text-sm">加载中...</div>
        <div v-else-if="!mcpStore.mcpServices.length" class="text-center py-10 text-white/30 text-sm border border-dashed border-white/10 rounded-2xl">
          暂无 MCP 服务<br/>请联系开发者在「后台管理」中添加
        </div>
        <div
          v-for="mcp in mcpStore.mcpServices"
          :key="mcp.id"
          class="glass-card p-4 rounded-xl"
        >
          <div class="flex items-center justify-between mb-2">
            <div class="flex items-center gap-3">
              <div class="w-9 h-9 rounded-xl flex items-center justify-center bg-[#8B5CF6]/10 border border-[#8B5CF6]/20 shrink-0">
                <Globe :size="16" class="text-[#8B5CF6]" />
              </div>
              <div>
                <p class="font-bold text-sm">{{ mcp.name }}</p>
                <span class="text-[10px] px-2 py-0.5 rounded-full bg-white/5 text-white/40">{{ mcp.connectionType }}</span>
              </div>
            </div>
            <div class="flex items-center gap-1.5 shrink-0">
              <span :class="['w-2 h-2 rounded-full', mcp.status === 'online' ? 'bg-[#10B981]' : 'bg-red-400']"></span>
              <span :class="['text-[10px] font-bold', mcp.status === 'online' ? 'text-[#10B981]' : 'text-red-400']">
                {{ mcp.status === 'online' ? '在线' : '离线' }}
              </span>
            </div>
          </div>
          <p v-if="mcp.description" class="text-xs text-white/40 pl-12 line-clamp-2">{{ mcp.description }}</p>
          <a v-if="mcp.docUrl" :href="mcp.docUrl" target="_blank" class="inline-flex items-center gap-1 text-[10px] text-[#00D1FF]/60 hover:text-[#00D1FF] pl-12 mt-1.5 transition-colors">
            <ExternalLink :size="10" /> 查看文档
          </a>
        </div>
      </div>
    </div>
  </div>

  <!-- 新建/编辑技能弹窗 -->
  <SkillFormModal
    :visible="showModal"
    :editing="!!editingSkill"
    :initial-data="editingSkill"
    :saving="saving"
    @close="showModal = false"
    @save="handleSave"
  />

  <!-- 删除确认 -->
  <ConfirmDialog
    :visible="!!deleteTarget"
    title="删除技能"
    :message="`确定删除技能「${deleteTarget?.name}」吗？`"
    @confirm="handleDelete"
    @cancel="deleteTarget = null"
  />
</template>
