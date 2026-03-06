import { createRouter, createWebHistory } from 'vue-router'

const routes = [
  {
    path: '/',
    redirect: '/login'
  },
  {
    path: '/login',
    name: 'Login',
    component: () => import('@/views/common/Login.vue')
  },
  {
    path: '/agent/home',
    name: 'AgentHome',
    component: () => import('@/views/agent/Home.vue'),
    meta: { requiresAuth: true, role: 'agent' }
  },
  {
    path: '/agent/practice',
    name: 'Practice',
    component: () => import('@/views/agent/Practice.vue'),
    meta: { requiresAuth: true, role: 'agent' }
  },
  {
    path: '/agent/practice/start',
    name: 'PracticeStart',
    component: () => import('@/views/agent/PracticeStart.vue'),
    meta: { requiresAuth: true, role: 'agent' }
  },
  {
    path: '/agent/report',
    name: 'Report',
    component: () => import('@/views/agent/Report.vue'),
    meta: { requiresAuth: true, role: 'agent' }
  },
  {
    path: '/agent/profile',
    name: 'Profile',
    component: () => import('@/views/agent/Profile.vue'),
    meta: { requiresAuth: true, role: 'agent' }
  },
  {
    path: '/agent/history',
    name: 'History',
    component: () => import('@/views/agent/History.vue'),
    meta: { requiresAuth: true, role: 'agent' }
  },
  {
    path: '/agent/growth',
    name: 'Growth',
    component: () => import('@/views/agent/Growth.vue'),
    meta: { requiresAuth: true, role: 'agent' }
  },
  {
    path: '/admin/home',
    name: 'AdminHome',
    component: () => import('@/views/admin/Home.vue'),
    meta: { requiresAuth: true, role: 'admin' }
  },
  {
    path: '/admin/training',
    name: 'TrainingManage',
    component: () => import('@/views/admin/TrainingManage.vue'),
    meta: { requiresAuth: true, role: 'admin' }
  },
  {
    path: '/admin/scenario',
    name: 'ScenarioManage',
    component: () => import('@/views/admin/ScenarioManage.vue'),
    meta: { requiresAuth: true, role: 'admin' }
  },
  {
    path: '/admin/knowledge',
    name: 'KnowledgeManage',
    component: () => import('@/views/admin/KnowledgeManage.vue'),
    meta: { requiresAuth: true, role: 'admin' }
  },
  {
    path: '/admin/agents',
    name: 'AgentsManage',
    component: () => import('@/views/admin/AgentsManage.vue'),
    meta: { requiresAuth: true, role: 'admin' }
  }
]

const router = createRouter({
  history: createWebHistory(),
  routes
})

// 路由守卫
router.beforeEach((to, from, next) => {
  const token = localStorage.getItem('token')
  const role = localStorage.getItem('role')

  if (to.meta.requiresAuth) {
    if (!token) {
      next('/login')
      return
    }
    if (to.meta.role && to.meta.role !== role) {
      // 角色不匹配，跳转到对应首页
      if (role === 'admin') {
        next('/admin/home')
      } else {
        next('/agent/home')
      }
      return
    }
  }
  next()
})

export default router
