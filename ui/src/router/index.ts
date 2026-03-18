import { createRouter, createWebHistory } from 'vue-router'
import { useAuthStore } from '@/stores/auth'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    // ── 全屏登录页（不使用 MainLayout）──────────────────────
    {
      path: '/login',
      name: 'Login',
      component: () => import('@/views/auth/LoginView.vue'),
      meta: { title: '登录 / 注册', public: true },
    },
    // ── 主应用（MainLayout 包裹，需登录）───────────────────
    {
      path: '/',
      component: () => import('@/layouts/MainLayout.vue'),
      meta: { requiresAuth: true },
      children: [
        { path: '', redirect: '/plaza' },
        {
          path: 'plaza',
          name: 'Plaza',
          component: () => import('@/views/plaza/PlazaView.vue'),
          meta: { title: '智能体广场', requiresAuth: true },
        },
        {
          path: 'studio',
          name: 'Studio',
          component: () => import('@/views/studio/StudioView.vue'),
          meta: { title: '智能体工作室', requiresAuth: true },
        },
        {
          path: 'capabilities',
          name: 'Capabilities',
          component: () => import('@/views/capabilities/CapabilitiesView.vue'),
          meta: { title: '能力中心', requiresAuth: true },
        },
        { path: 'admin', name: 'Admin',
          component: () => import('@/views/admin/AdminView.vue'),
          meta: { title: '后台管理', requiresAuth: true } },
        { path: 'permissions', name: 'Permissions',
          component: () => import('@/views/permissions/PermissionsView.vue'),
          meta: { title: '权限管理', requiresAuth: true } },
      ],
    },
  ],
})

// ── 全局导航守卫 ──────────────────────────────────────────────
router.beforeEach((to, _from, next) => {
  const authStore = useAuthStore()
  if (to.meta.requiresAuth && !authStore.isLoggedIn) {
    next({ name: 'Login', query: { redirect: to.fullPath } })
  } else if (to.name === 'Login' && authStore.isLoggedIn) {
    next({ path: '/' })
  } else if ((to.path.startsWith('/admin') || to.path.startsWith('/permissions')) && authStore.isLoggedIn && !authStore.isAdmin) {
    // 普通用户不得访问后台管理
    next({ path: '/plaza' })
  } else {
    next()
  }
})

export default router
