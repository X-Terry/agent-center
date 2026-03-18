<script setup lang="ts">
/**
 * 图标动态渲染器 - 根据图标名称渲染对应的 Lucide 图标
 */
import {
  Bot, Brain, Briefcase, Building2, Calculator, BarChart3, ChartBar, ChartLine,
  ClipboardList, Code2, Cpu, Database, FileSearch, FileText, Globe,
  Headphones, HelpCircle, LayoutDashboard, LineChart, Link, Lock,
  Mail, MessageSquare, Network, PieChart, Rocket, Search, Server,
  Settings, ShieldAlert, ShieldCheck, Sparkles, Star, Target, TrendingUp,
  Users, Wallet, Wrench, Zap, Factory, Package, BookOpen,
  HandCoins, ScanEye, Landmark, Microscope, MonitorCheck, Truck, UserCog,
} from 'lucide-vue-next'

defineProps<{ name: string; size?: number; class?: string }>()

const iconMap: Record<string, any> = {
  Bot, Brain, Briefcase, Building2, Calculator, BarChart3, ChartBar, ChartLine,
  ClipboardList, Code2, Cpu, Database, FileSearch, FileText, Globe,
  Headphones, HelpCircle, LayoutDashboard, LineChart, Link, Lock,
  Mail, MessageSquare, Network, PieChart, Rocket, Search, Server,
  Settings, ShieldAlert, ShieldCheck, Sparkles, Star, Target, TrendingUp,
  Users, Wallet, Wrench, Zap, Factory, Package, BookOpen,
  HandCoins, ScanEye, Landmark, Microscope, MonitorCheck, Truck, UserCog,
}
</script>

<template>
  <component :is="iconMap[name] || Bot" :size="size || 20" :class="$props.class" />
</template>
