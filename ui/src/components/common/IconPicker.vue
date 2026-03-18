<script setup lang="ts">
/**
 * 图标宫格选择器
 * 点击图标格子选中，支持分类展示
 */
import {
  Bot, Brain, Briefcase, Building2, Calculator, ChartBar, ChartLine,
  ClipboardList, Code2, Cpu, Database, FileSearch, FileText, Globe,
  Headphones, HelpCircle, LayoutDashboard, LineChart, Link, Lock,
  Mail, MessageSquare, Network, PieChart, Rocket, Search, Server,
  Settings, ShieldAlert, ShieldCheck, Sparkles, Star, Target, TrendingUp,
  Users, Wallet, Wrench, Zap, Factory, Package, BookOpen, BarChart3,
  HandCoins, ScanEye, Landmark, Microscope, MonitorCheck, Truck, UserCog,
} from 'lucide-vue-next'

const props = defineProps<{ modelValue: string }>()
const emit = defineEmits<{ 'update:modelValue': [value: string] }>()

// 图标列表（名称 → 组件）
const ICONS: { name: string; component: any; label: string }[] = [
  { name: 'Bot',           component: Bot,           label: 'AI' },
  { name: 'Brain',         component: Brain,         label: '思维' },
  { name: 'Sparkles',      component: Sparkles,      label: '智能' },
  { name: 'Rocket',        component: Rocket,        label: '效率' },
  { name: 'Star',          component: Star,          label: '收藏' },
  { name: 'Target',        component: Target,        label: '目标' },
  { name: 'Briefcase',     component: Briefcase,     label: '业务' },
  { name: 'Building2',     component: Building2,     label: '企业' },
  { name: 'Factory',       component: Factory,       label: '工厂' },
  { name: 'Package',       component: Package,       label: '物流' },
  { name: 'Truck',         component: Truck,         label: '运输' },
  { name: 'Landmark',      component: Landmark,      label: '金融' },
  { name: 'Wallet',        component: Wallet,        label: '财务' },
  { name: 'Calculator',    component: Calculator,    label: '计算' },
  { name: 'HandCoins',     component: HandCoins,     label: '结算' },
  { name: 'ChartBar',      component: ChartBar,      label: '图表' },
  { name: 'BarChart3',     component: BarChart3,     label: '统计' },
  { name: 'LineChart',     component: LineChart,     label: '趋势' },
  { name: 'PieChart',      component: PieChart,      label: '占比' },
  { name: 'TrendingUp',    component: TrendingUp,    label: '增长' },
  { name: 'ChartLine',     component: ChartLine,     label: '折线' },
  { name: 'Users',         component: Users,         label: 'HR' },
  { name: 'UserCog',       component: UserCog,       label: '人事' },
  { name: 'Headphones',    component: Headphones,    label: '客服' },
  { name: 'MessageSquare', component: MessageSquare, label: '消息' },
  { name: 'Mail',          component: Mail,          label: '邮件' },
  { name: 'ShieldAlert',   component: ShieldAlert,   label: '审计' },
  { name: 'ShieldCheck',   component: ShieldCheck,   label: '合规' },
  { name: 'Lock',          component: Lock,          label: '安全' },
  { name: 'ScanEye',       component: ScanEye,       label: '监控' },
  { name: 'Code2',         component: Code2,         label: '代码' },
  { name: 'Server',        component: Server,        label: '服务器' },
  { name: 'Database',      component: Database,      label: '数据库' },
  { name: 'Cpu',           component: Cpu,           label: 'IT' },
  { name: 'Network',       component: Network,       label: '网络' },
  { name: 'MonitorCheck',  component: MonitorCheck,  label: '运维' },
  { name: 'Globe',         component: Globe,         label: '全球' },
  { name: 'Link',          component: Link,          label: '链接' },
  { name: 'Search',        component: Search,        label: '搜索' },
  { name: 'FileSearch',    component: FileSearch,    label: '检索' },
  { name: 'FileText',      component: FileText,      label: '文档' },
  { name: 'BookOpen',      component: BookOpen,      label: '知识' },
  { name: 'ClipboardList', component: ClipboardList, label: '清单' },
  { name: 'LayoutDashboard',component: LayoutDashboard,label: '看板' },
  { name: 'Microscope',    component: Microscope,    label: '研究' },
  { name: 'Wrench',        component: Wrench,        label: '工具' },
  { name: 'Settings',      component: Settings,      label: '配置' },
  { name: 'HelpCircle',    component: HelpCircle,    label: '帮助' },
  { name: 'Zap',           component: Zap,           label: '闪电' },
]
</script>

<template>
  <div class="grid grid-cols-8 gap-1.5 max-h-28 overflow-y-auto custom-scrollbar pr-0.5">
    <button
      v-for="icon in ICONS"
      :key="icon.name"
      @click="emit('update:modelValue', icon.name)"
      :title="icon.label"
      :class="[
        'flex flex-col items-center justify-center gap-1 p-2 rounded-xl border transition-all',
        modelValue === icon.name
          ? 'border-[#00D1FF] bg-[#00D1FF]/15 text-[#00D1FF]'
          : 'border-white/10 bg-white/3 text-white/40 hover:border-white/30 hover:text-white/70 hover:bg-white/5'
      ]"
    >
      <component :is="icon.component" :size="17" />
      <span class="text-[8px] leading-none truncate w-full text-center">{{ icon.label }}</span>
    </button>
  </div>
</template>
