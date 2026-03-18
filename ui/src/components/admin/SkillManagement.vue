<script setup lang="ts">
/** 技能管理表格 - 后台管理用（完整增删改查） */
import { ref, onMounted } from 'vue'
import { Zap, Plus, Pencil, Trash2 } from 'lucide-vue-next'
import { useSkillStore } from '@/stores/skill'
import SkillFormModal from './SkillFormModal.vue'
import ConfirmDialog from '@/components/common/ConfirmDialog.vue'

const skillStore = useSkillStore()

// ── 弹窗状态 ──────────────────────────────────────────────────
const showModal = ref(false)
const editingSkill = ref<any>(null)
const deleteTarget = ref<any>(null)
const saving = ref(false)

onMounted(() => skillStore.fetchSkills())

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
    editingSkill.value = null
  } catch (err: any) {
    console.error('[SkillManagement] 保存失败:', err?.response?.data?.message || err?.message)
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
  <div class="glass-panel p-6 rounded-2xl border border-white/10">
    <div class="flex items-center justify-between mb-4">
      <h4 class="text-lg font-bold text-[#F59E0B] flex items-center gap-2">
        <Zap :size="18" /> 技能管理
        <span class="text-xs font-normal text-white/30 ml-1">({{ skillStore.skills.length }})</span>
      </h4>
      <button
        @click="openCreate"
        class="flex items-center gap-1 px-3 py-1.5 bg-[#F59E0B]/20 text-[#F59E0B] rounded-lg hover:bg-[#F59E0B]/30 transition-all text-xs font-bold"
      >
        <Plus :size="14" /> 新增技能
      </button>
    </div>

    <!-- 加载中 -->
    <div v-if="skillStore.loading" class="text-center py-8 text-white/30 text-sm">加载中...</div>

    <!-- 空状态 -->
    <div v-else-if="!skillStore.skills.length" class="text-center py-8 text-white/30 text-sm">
      暂无技能，点击「新增技能」创建第一个
    </div>

    <!-- 表格 -->
    <div v-else class="overflow-x-auto">
      <table class="w-full text-left text-sm">
        <thead>
          <tr class="border-b border-white/10 text-white/40">
            <th class="pb-3 font-medium">名称</th>
            <th class="pb-3 font-medium">类别</th>
            <th class="pb-3 font-medium">描述</th>
            <th class="pb-3 font-medium text-right">操作</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-white/5">
          <tr v-for="skill in skillStore.skills" :key="skill.id" class="hover:bg-white/5 transition-colors">
            <td class="py-3 font-medium">{{ skill.name }}</td>
            <td class="py-3"><span class="px-2 py-1 bg-white/5 rounded-md text-xs">{{ skill.category }}</span></td>
            <td class="py-3 text-white/60 truncate max-w-xs">{{ skill.description }}</td>
            <td class="py-3 text-right flex items-center justify-end gap-2">
              <button @click="openEdit(skill)" class="p-1.5 text-[#00D1FF] hover:bg-[#00D1FF]/10 rounded-lg transition-all">
                <Pencil :size="14" />
              </button>
              <button @click="deleteTarget = skill" class="p-1.5 text-red-400 hover:bg-red-400/10 rounded-lg transition-all">
                <Trash2 :size="14" />
              </button>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>

  <!-- 新增/编辑弹窗 -->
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
