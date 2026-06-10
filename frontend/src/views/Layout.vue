<template>
  <el-container class="layout-container">
    <el-aside :width="collapsed ? '64px' : '240px'" class="aside-menu">
      <div class="logo-section">
        <div class="logo-icon">🚢</div>
        <transition name="fade">
          <span v-if="!collapsed" class="logo-text">航运系统</span>
        </transition>
      </div>

      <el-menu
        :default-active="currentRoute"
        :collapse="collapsed"
        :collapse-transition="false"
        class="menu-list"
        @select="handleMenuSelect"
      >
        <el-menu-item index="/dashboard">
          <el-icon><DataAnalysis /></el-icon>
          <template #title>数据仪表盘</template>
        </el-menu-item>

        <el-menu-item index="/ships">
          <el-icon><Ship /></el-icon>
          <template #title>船舶管理</template>
        </el-menu-item>

        <el-menu-item index="/cargos">
          <el-icon><Box /></el-icon>
          <template #title>货物管理</template>
        </el-menu-item>

        <el-menu-item index="/crews">
          <el-icon><User /></el-icon>
          <template #title>人员管理</template>
        </el-menu-item>

        <el-menu-item index="/routes">
          <el-icon><Location /></el-icon>
          <template #title>航线管理</template>
        </el-menu-item>

        <el-menu-item index="/reports">
          <el-icon><Document /></el-icon>
          <template #title>统计分析</template>
        </el-menu-item>

        <el-menu-item index="/track">
          <el-icon><Aim /></el-icon>
          <template #title>轨迹可视化</template>
        </el-menu-item>

      </el-menu>

      <div class="collapse-btn" @click="collapsed = !collapsed">
        <el-icon><Fold v-if="!collapsed" /><Expand v-else /></el-icon>
      </div>
    </el-aside>

    <el-container>
      <el-header class="header">
        <div class="header-left">
          <el-breadcrumb separator="/">
            <el-breadcrumb-item>首页</el-breadcrumb-item>
            <el-breadcrumb-item v-if="currentTitle">{{ currentTitle }}</el-breadcrumb-item>
          </el-breadcrumb>
        </div>

        <div class="header-right">
          <el-tooltip content="刷新并返回首页" placement="bottom">
            <el-icon :size="20" class="refresh-btn" @click="handleRefresh"><Refresh /></el-icon>
          </el-tooltip>

          <el-dropdown @command="handleCommand">
            <div class="user-info">
              <el-avatar :size="32" class="user-avatar">
                {{ authStore.user?.username?.charAt(0).toUpperCase() }}
              </el-avatar>
              <span class="username">{{ authStore.user?.username }}</span>
              <el-tag :type="authStore.isAdmin() ? 'danger' : 'info'" size="small" class="role-tag">
                {{ authStore.user?.user_role }}
              </el-tag>
            </div>
            <template #dropdown>
              <el-dropdown-menu>
                <el-dropdown-item command="profile">个人信息</el-dropdown-item>
                <el-dropdown-item command="logout" divided>退出登录</el-dropdown-item>
              </el-dropdown-menu>
            </template>
          </el-dropdown>
        </div>
      </el-header>

      <el-main class="main-content">
        <router-view v-slot="{ Component }">
          <transition name="fade-transform" mode="out-in">
            <component :is="Component" />
          </transition>
        </router-view>
      </el-main>
    </el-container>
  </el-container>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue';
import { useRouter, useRoute } from 'vue-router';
import { ElMessage, ElMessageBox } from 'element-plus';
import { useAuthStore } from '../stores/auth';
import {
  DataAnalysis,
  Ship,
  Box,
  User,
  Location,
  Document,
  Fold,
  Expand,
  Bell,
  Refresh,
  Aim
} from '@element-plus/icons-vue';

const router = useRouter();
const route = useRoute();
const authStore = useAuthStore();

const collapsed = ref(false);

const currentRoute = computed(() => route.path);
const currentTitle = computed(() => route.meta.title as string);

function handleMenuSelect(index: string) {
  router.push(index);
}

function handleRefresh() {
  router.push('/dashboard');
  // 触发页面刷新
  window.location.reload();
}

async function handleCommand(command: string) {
  if (command === 'logout') {
    try {
      await ElMessageBox.confirm('确定要退出登录吗？', '提示', {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning'
      });
      await authStore.logout();
      ElMessage.success('已退出登录');
      router.push('/login');
    } catch (error) {
    }
  } else if (command === 'profile') {
    router.push('/profile');
  }
}
</script>

<style scoped>
.layout-container {
  height: 100vh;
  background: #f5f7fa;
}

.aside-menu {
  background: linear-gradient(180deg, #1e3c72 0%, #2a5298 100%);
  transition: width 0.3s;
  display: flex;
  flex-direction: column;
  box-shadow: 2px 0 8px rgba(0, 0, 0, 0.1);
}

.logo-section {
  height: 60px;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 0 20px;
  color: white;
  border-bottom: 1px solid rgba(255, 255, 255, 0.1);
}

.logo-icon {
  font-size: 28px;
}

.logo-text {
  margin-left: 12px;
  font-size: 18px;
  font-weight: 600;
}

.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.3s;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}

.menu-list {
  flex: 1;
  border: none;
  background: transparent;
  overflow-y: auto;
}

:deep(.el-menu-item) {
  color: rgba(255, 255, 255, 0.8);
  transition: all 0.3s;
}

:deep(.el-menu-item:hover) {
  background: rgba(255, 255, 255, 0.1);
  color: white;
}

:deep(.el-menu-item.is-active) {
  background: rgba(255, 255, 255, 0.15);
  color: white;
}

.collapse-btn {
  height: 50px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: white;
  cursor: pointer;
  border-top: 1px solid rgba(255, 255, 255, 0.1);
  transition: background 0.3s;
}

.collapse-btn:hover {
  background: rgba(255, 255, 255, 0.1);
}

.header {
  background: white;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 24px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.05);
  z-index: 10;
}

.header-left {
  flex: 1;
}

.header-right {
  display: flex;
  align-items: center;
  gap: 24px;
}

.refresh-btn {
  cursor: pointer;
  color: #606266;
  transition: color 0.3s, transform 0.3s;
}

.refresh-btn:hover {
  color: #1e3c72;
  transform: rotate(180deg);
}

.user-info {
  display: flex;
  align-items: center;
  gap: 12px;
  cursor: pointer;
  padding: 8px 12px;
  border-radius: 8px;
  transition: background 0.3s;
}

.user-info:hover {
  background: #f5f7fa;
}

.user-avatar {
  background: linear-gradient(135deg, #1e3c72 0%, #2a5298 100%);
  color: white;
  font-weight: 600;
}

.username {
  font-size: 14px;
  font-weight: 500;
  color: #303133;
}

.role-tag {
  font-size: 12px;
}

.main-content {
  padding: 24px;
  overflow-y: auto;
}

.fade-transform-enter-active,
.fade-transform-leave-active {
  transition: all 0.3s;
}

.fade-transform-enter-from {
  opacity: 0;
  transform: translateX(-30px);
}

.fade-transform-leave-to {
  opacity: 0;
  transform: translateX(30px);
}
</style>
