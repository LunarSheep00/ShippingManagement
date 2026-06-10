import { defineStore } from 'pinia';
import { ref } from 'vue';
import { authAPI } from '../utils/api';
import type { SystemUser } from '../types/database';

export const useAuthStore = defineStore('auth', () => {
  const user = ref<SystemUser | null>(null);
  const isAuthenticated = ref(false);
  const loading = ref(false);

  async function login(username: string, password: string) {
    loading.value = true;
    console.log('===== [前端] 开始登录流程 =====');
    console.log('[前端] 步骤 1: 接收到登录请求');
    console.log('[前端] 用户名:', username);
    console.log('[前端] 密码:', password);
    console.log('[前端] 密码长度:', password?.length);
    
    try {
      console.log('[前端] 步骤 2: 调用 authAPI.login');
      console.log('[前端] API 地址:', import.meta.env.VITE_API_URL || 'http://localhost:3000/api');
      
      const response = await authAPI.login(username, password);
      
      console.log('[前端] 步骤 3: 收到后端响应');
      console.log('[前端] 响应状态:', response.status);
      console.log('[前端] 响应数据:', response.data);
      
      const { user: userData, token } = response.data;
      
      console.log('[前端] 步骤 4: 解析响应数据');
      console.log('[前端] 用户信息:', userData);
      console.log('[前端] Token 长度:', token?.length);
      console.log('[前端] Token 前缀:', token?.substring(0, 20));

      user.value = userData;
      isAuthenticated.value = true;
      
      // 保存 token 和用户信息到 localStorage
      localStorage.setItem('token', token);
      localStorage.setItem('currentUser', JSON.stringify(userData));

      console.log('[前端] 步骤 5: 登录成功，数据已保存到 localStorage');
      console.log('===== [前端] 登录流程完成 ✓ =====');
      
      return userData;
    } catch (error: any) {
      console.error('===== [前端] 登录失败 ✗ =====');
      console.error('[前端] 错误对象:', error);
      console.error('[前端] 错误响应:', error.response);
      console.error('[前端] 响应状态:', error.response?.status);
      console.error('[前端] 响应数据:', error.response?.data);
      console.error('[前端] 错误信息:', error.message);
      
      const message = error.response?.data?.message || '登录失败';
      throw new Error(message);
    } finally {
      loading.value = false;
    }
  }

  async function register(userData: {
    username: string;
    password: string;
    email?: string;
    phone?: string;
    user_role: '系统管理员' | '观察员';
  }) {
    loading.value = true;
    try {
      const response = await authAPI.register(userData);
      return response.data;
    } catch (error: any) {
      const message = error.response?.data?.message || '注册失败';
      throw new Error(message);
    } finally {
      loading.value = false;
    }
  }

  async function logout() {
    user.value = null;
    isAuthenticated.value = false;
    localStorage.removeItem('token');
    localStorage.removeItem('currentUser');
  }

  function checkAuth() {
    const savedUser = localStorage.getItem('currentUser');
    if (savedUser) {
      user.value = JSON.parse(savedUser);
      isAuthenticated.value = true;
    }
  }

  function isAdmin() {
    return user.value?.user_role === '系统管理员';
  }

  return {
    user,
    isAuthenticated,
    loading,
    login,
    register,
    logout,
    checkAuth,
    isAdmin
  };
});
