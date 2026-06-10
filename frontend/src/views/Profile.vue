<template>
  <div class="profile-page">
    <div class="page-header">
      <h2>个人信息</h2>
    </div>

    <el-card class="profile-card">
      <template #header>
        <div class="card-header">
          <span>基本信息</span>
        </div>
      </template>

      <div class="profile-content">
        <div class="avatar-section">
          <el-avatar :size="100" class="user-avatar">
            {{ userInfo.username?.charAt(0).toUpperCase() }}
          </el-avatar>
          <div class="user-basic">
            <h3>{{ userInfo.username }}</h3>
            <el-tag :type="isAdmin ? 'danger' : 'info'" size="large">
              {{ userInfo.user_role }}
            </el-tag>
          </div>
        </div>

        <el-divider />

        <el-descriptions :column="2" border>
          <el-descriptions-item label="用户名">{{ userInfo.username }}</el-descriptions-item>
          <el-descriptions-item label="角色">{{ userInfo.user_role }}</el-descriptions-item>
          <el-descriptions-item label="邮箱">
            {{ userInfo.user_email || '未设置' }}
          </el-descriptions-item>
          <el-descriptions-item label="手机号">
            {{ userInfo.user_phone || '未设置' }}
          </el-descriptions-item>
          <el-descriptions-item label="注册时间" :span="2">
            {{ formatDateTime(userInfo.created_at) }}
          </el-descriptions-item>
        </el-descriptions>

        <div class="action-buttons">
          <el-button type="primary" @click="handleEdit">
            <el-icon><Edit /></el-icon>
            编辑信息
          </el-button>
          <!--<el-button type="warning" @click="handleChangePassword">
            修改密码
          </el-button>--> 
        </div>
      </div>
    </el-card>

    <!-- 编辑信息对话框 -->
    <el-dialog v-model="editDialogVisible" title="编辑个人信息" width="600px">
      <el-form :model="editForm" ref="editFormRef" label-width="100px">
        <el-form-item label="邮箱">
          <el-input v-model="editForm.user_email" placeholder="请输入邮箱" />
        </el-form-item>
        <el-form-item label="手机号">
          <el-input v-model="editForm.user_phone" placeholder="请输入手机号" />
        </el-form-item>
      </el-form>

      <template #footer>
        <el-button @click="editDialogVisible = false">取消</el-button>
        <el-button type="primary" @click="handleSubmitEdit">确定</el-button>
      </template>
    </el-dialog>

    <!-- 修改密码对话框 -->
    <el-dialog v-model="pwdDialogVisible" title="修改密码" width="500px">
      <el-form :model="pwdForm" ref="pwdFormRef" label-width="100px">
        <el-form-item label="原密码">
          <el-input v-model="pwdForm.old_password" type="password" placeholder="请输入原密码" />
        </el-form-item>
        <el-form-item label="新密码">
          <el-input v-model="pwdForm.new_password" type="password" placeholder="请输入新密码（3-20位）" />
          <div style="color:#909399; font-size:12px; margin-top:6px;">原密码需与数据库密码一致方可更改</div>
        </el-form-item>
      </el-form>

      <template #footer>
        <el-button @click="pwdDialogVisible = false">取消</el-button>
        <el-button type="primary" @click="handleSubmitPassword">确定</el-button>
      </template>
    </el-dialog>

  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue';
import { ElMessage, type FormInstance } from 'element-plus';
import { Edit } from '@element-plus/icons-vue';
import { useAuthStore } from '../stores/auth';
import { formatDateTime } from '../utils/format';
import api from '../utils/api';

const authStore = useAuthStore();

const userInfo = ref({
  username: '',
  user_role: '',
  user_email: '',
  user_phone: '',
  created_at: ''
});

const isAdmin = computed(() => userInfo.value.user_role === '系统管理员');

const editDialogVisible = ref(false);
const editForm = ref({
  user_email: '',
  user_phone: ''
});
const editFormRef = ref<FormInstance>();

const pwdDialogVisible = ref(false);
const pwdForm = ref({
  old_password: '',
  new_password: ''
});
const pwdFormRef = ref<FormInstance>();

async function loadUserInfo() {
  try {
    const response = await api.get('/auth/profile');
    userInfo.value = response.data;
  } catch (error) {
    console.error('加载用户信息失败:', error);
    // 从本地存储获取
    const storedUser = localStorage.getItem('currentUser');
    if (storedUser) {
      const user = JSON.parse(storedUser);
      userInfo.value = {
        username: user.username || '',
        user_role: user.user_role || '',
        user_email: user.user_email ?? user.email ?? '',
        user_phone: user.user_phone ?? user.phone ?? '',
        created_at: user.created_at || new Date().toISOString()
      };
    }
  }
}

function handleEdit() {
  editForm.value = {
    user_email: userInfo.value.user_email || '',
    user_phone: userInfo.value.user_phone || ''
  };
  editDialogVisible.value = true;
}

async function handleSubmitEdit() {
  try {
    await api.put('/auth/profile', editForm.value);
    ElMessage.success('更新成功');
    editDialogVisible.value = false;
    loadUserInfo();
    
    // 更新本地存储
    const storedUser = localStorage.getItem('currentUser');
    if (storedUser) {
      const user = JSON.parse(storedUser);
      user.user_email = editForm.value.user_email;
      user.user_phone = editForm.value.user_phone;
      localStorage.setItem('currentUser', JSON.stringify(user));
    }
  } catch (error: any) {
    console.error('更新个人信息失败:', error);
    ElMessage.error(error.response?.data?.message || '更新失败');
  }
}

function handleChangePassword() {
  pwdForm.value = { old_password: '', new_password: '' };
  pwdDialogVisible.value = true;
}

async function handleSubmitPassword() {
  try {
    if (!pwdForm.value.old_password || !pwdForm.value.new_password) {
      ElMessage.warning('请填写原密码和新密码');
      return;
    }
    if (pwdForm.value.new_password.length < 3 || pwdForm.value.new_password.length > 20) {
      ElMessage.warning('新密码长度需为3-20位');
      return;
    }
    await api.put('/auth/change-password', pwdForm.value);
    ElMessage.success('密码修改成功');
    pwdDialogVisible.value = false;
  } catch (error: any) {
    ElMessage.error(error.response?.data?.message || '密码修改失败');
  }
}

onMounted(() => {
  loadUserInfo();
});
</script>

<style scoped>
.profile-page {
  width: 100%;
  max-width: 1000px;
  margin: 0 auto;
}

.page-header {
  margin-bottom: 24px;
}

.page-header h2 {
  font-size: 24px;
  font-weight: 600;
  color: #303133;
  margin: 0;
}

.profile-card {
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.08);
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 16px;
  font-weight: 600;
}

.profile-content {
  padding: 20px 0;
}

.avatar-section {
  display: flex;
  align-items: center;
  gap: 24px;
  margin-bottom: 24px;
}

.user-avatar {
  background: linear-gradient(135deg, #1e3c72 0%, #2a5298 100%);
  color: white;
  font-weight: 600;
  font-size: 40px;
}

.user-basic h3 {
  margin: 0 0 12px 0;
  font-size: 24px;
  color: #303133;
}

.action-buttons {
  margin-top: 24px;
  display: flex;
  gap: 12px;
}
</style>

