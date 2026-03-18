/**
 * 技能状态管理
 */

import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import type { Skill, CreateSkillDto, UpdateSkillDto } from '@/types/skill'
import * as skillApi from '@/api/skill'

export const useSkillStore = defineStore('skill', () => {
    const skills = ref<Skill[]>([])
    const loading = ref(false)
    const filter = ref('全部类别')

    /** 按类别过滤后的技能 */
    const filteredSkills = computed(() => {
        if (filter.value === '全部类别') return skills.value
        return skills.value.filter(s => s.category === filter.value)
    })

    /** 所有类别列表 */
    const categories = computed(() => {
        return [...new Set(skills.value.map(s => s.category).filter(Boolean))]
    })

    async function fetchSkills() {
        loading.value = true
        try {
            const data = await skillApi.getSkills()
            skills.value = data as unknown as Skill[]
        } catch (error) {
            console.error('获取技能列表失败:', error)
        } finally {
            loading.value = false
        }
    }

    async function addSkill(data: CreateSkillDto) {
        const newSkill = await skillApi.createSkill(data) as unknown as Skill
        skills.value.push(newSkill)
        return newSkill
    }

    async function editSkill(id: string, data: UpdateSkillDto) {
        const updated = await skillApi.updateSkill(id, data) as unknown as Skill
        const index = skills.value.findIndex(s => s.id === id)
        if (index !== -1) skills.value[index] = updated
        return updated
    }

    async function removeSkill(id: string) {
        await skillApi.deleteSkill(id)
        skills.value = skills.value.filter(s => s.id !== id)
    }

    return { skills, loading, filter, filteredSkills, categories, fetchSkills, addSkill, editSkill, removeSkill }
})
