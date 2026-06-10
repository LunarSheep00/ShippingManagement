import { createRouter, createWebHistory } from 'vue-router';
import { useAuthStore } from '../stores/auth';

const router = createRouter({
  history: createWebHistory(),
  routes: [
    {
      path: '/login',
      name: 'Login',
      component: () => import('../views/Login.vue')
    },
    {
      path: '/',
      name: 'Layout',
      component: () => import('../views/Layout.vue'),
      redirect: '/dashboard',
      meta: { requiresAuth: true },
      children: [
        {
          path: '/dashboard',
          name: 'Dashboard',
          component: () => import('../views/Dashboard.vue'),
          meta: { title: '数据仪表盘' }
        },
        {
          path: '/ships',
          name: 'Ships',
          component: () => import('../views/Ships.vue'),
          meta: { title: '船舶管理' }
        },
        {
          path: '/cargos',
          name: 'Cargos',
          component: () => import('../views/Cargos.vue'),
          meta: { title: '货物管理' }
        },
        {
          path: '/crews',
          name: 'Crews',
          component: () => import('../views/Crews.vue'),
          meta: { title: '人员管理' }
        },
        {
          path: '/routes',
          name: 'Routes',
          component: () => import('../views/Routes.vue'),
          meta: { title: '航线管理' }
        },
        {
          path: '/track',
          name: 'TrackVisualization',
          component: () => import('../views/TrackVisualization.vue'),
          meta: { title: '轨迹可视化' }
        },
        {
          path: '/reports',
          name: 'Reports',
          component: () => import('../views/Reports.vue'),
          meta: { title: '统计分析' }
        },
        {
          path: '/profile',
          name: 'Profile',
          component: () => import('../views/Profile.vue'),
          meta: { title: '个人信息' }
        }
      ]
    }
  ]
});

router.beforeEach((to, _from, next) => {
  const authStore = useAuthStore();
  authStore.checkAuth();

  if (to.meta.requiresAuth && !authStore.isAuthenticated) {
    next('/login');
  } else if (to.path === '/login' && authStore.isAuthenticated) {
    next('/dashboard');
  } else {
    next();
  }
});

export default router;
