<template>
  <div class="crews-page">
    <div class="page-header">
      <h2>人员管理</h2>
      <el-button v-if="authStore.isAdmin()" type="primary" @click="handleAdd">
        <el-icon><Plus /></el-icon>
        新增船员
      </el-button>
    </div>

    <el-tabs v-model="activeTab">
      <el-tab-pane label="船员列表" name="crews">
        <div class="search-bar">
          <el-input
            v-model="crewSearchQuery"
            placeholder="搜索船员姓名或职位"
            clearable
            style="width: 300px"
          >
            <template #prefix>
              <el-icon><Search /></el-icon>
            </template>
          </el-input>
        </div>

        <el-table :data="filteredCrews" border style="width: 100%">
          <el-table-column prop="crew_id" label="船员ID" width="100" />
          <el-table-column prop="crew_name" label="姓名" />
          <el-table-column prop="crew_position" label="职位" />
          <el-table-column prop="certificate_info" label="证书信息" />
          <el-table-column prop="certificate_expiry" label="证书有效期" width="120">
            <template #default="{ row }">
              <span :class="getCertificateClass(row.certificate_expiry)">
                {{ row.certificate_expiry ? formatDate(row.certificate_expiry) : '-' }}
              </span>
            </template>
          </el-table-column>
          <el-table-column label="操作" width="200" v-if="authStore.isAdmin()">
            <template #default="{ row }">
              <el-button size="small" type="primary" @click="handleEdit(row)">编辑</el-button>
              <el-button size="small" type="danger" @click="handleDelete(row)">删除</el-button>
            </template>
          </el-table-column>
        </el-table>
      </el-tab-pane>

      <el-tab-pane label="排班管理" name="schedules">
        <div class="search-bar">
          <el-input
            v-model="scheduleSearchQuery"
            placeholder="搜索船舶或船员姓名"
            clearable
            style="width: 300px"
          >
            <template #prefix>
              <el-icon><Search /></el-icon>
            </template>
          </el-input>
          
          <el-button v-if="authStore.isAdmin()" type="primary" @click="handleAddSchedule" style="margin-left: 10px">
            <el-icon><Plus /></el-icon>
            新增排班
          </el-button>
        </div>

        <el-table :data="filteredSchedules" border style="width: 100%">
          <el-table-column prop="schedule_id" label="排班ID" width="100" />
          <el-table-column prop="ship_name" label="船舶名称" width="150" />
          <el-table-column prop="crew_name" label="船员姓名" width="120" />
          <el-table-column label="排班日期" width="120">
            <template #default="{ row }">
              {{ formatDate(row.schedule_date) }}
            </template>
          </el-table-column>
          <el-table-column prop="shift_type" label="班次类型" />
          <el-table-column label="操作" width="220" v-if="authStore.isAdmin()">
            <template #default="{ row }">
              <el-button size="small" type="primary" @click="handleEditSchedule(row)" style="margin-right:8px">编辑</el-button>
              <el-button size="small" type="danger" @click="handleDeleteSchedule(row)">删除</el-button>
            </template>
          </el-table-column>
        </el-table>
      </el-tab-pane>

      <el-tab-pane label="考勤记录" name="attendance">
        <div class="search-bar">
          <el-input
            v-model="attendanceSearchQuery"
            placeholder="搜索船员姓名"
            clearable
            style="width: 300px"
          >
            <template #prefix>
              <el-icon><Search /></el-icon>
            </template>
          </el-input>
          
          <el-select v-model="attendanceStatusFilter" placeholder="出勤状态" clearable style="width: 150px; margin-left: 10px;">
            <el-option label="出勤" value="出勤" />
            <el-option label="缺勤" value="缺勤" />
            <el-option label="迟到" value="迟到" />
            <el-option label="早退" value="早退" />
          </el-select>
          
          <el-button v-if="authStore.isAdmin()" type="primary" @click="handleAddAttendance" style="margin-left: 10px">
            <el-icon><Plus /></el-icon>
            新增考勤
          </el-button>
        </div>

        <el-table :data="filteredAttendances" border style="width: 100%">
          <el-table-column prop="attendance_id" label="考勤ID" width="100" />
          <el-table-column prop="crew_name" label="船员姓名" width="120" />
          <el-table-column label="考勤日期" width="120">
            <template #default="{ row }">
              {{ formatDate(row.attendance_date) }}
            </template>
          </el-table-column>
          <el-table-column prop="attendance_status" label="出勤状态">
            <template #default="{ row }">
              <el-tag :type="getAttendanceType(row.attendance_status)">
                {{ row.attendance_status }}
              </el-tag>
            </template>
          </el-table-column>
          <el-table-column label="操作" width="200" v-if="authStore.isAdmin()">
            <template #default="{ row }">
              <el-button size="small" type="primary" @click="handleEditAttendance(row)" style="margin-right:8px">编辑</el-button>
              <el-button size="small" type="danger" @click="handleDeleteAttendance(row)">删除</el-button>
            </template>
          </el-table-column>
        </el-table>
      </el-tab-pane>
    </el-tabs>

    <el-dialog v-model="dialogVisible" :title="dialogTitle" width="600px">
      <el-form :model="formData" ref="formRef" label-width="120px">
        <el-form-item label="船员姓名" required>
          <el-input v-model="formData.crew_name" />
        </el-form-item>
        <el-form-item label="船员职位" required>
          <el-select v-model="formData.crew_position" style="width: 100%">
            <el-option label="船长" value="船长" />
            <el-option label="大副" value="大副" />
            <el-option label="二副" value="二副" />
            <el-option label="三副" value="三副" />
            <el-option label="轮机长" value="轮机长" />
            <el-option label="大管轮" value="大管轮" />
            <el-option label="二管轮" value="二管轮" />
            <el-option label="三管轮" value="三管轮" />
            <el-option label="水手长" value="水手长" />
            <el-option label="水手" value="水手" />
            <el-option label="机工" value="机工" />
            <el-option label="医生" value="医生" />
            <el-option label="厨师" value="厨师" />
          </el-select>
        </el-form-item>
        <el-form-item label="证书信息">
          <el-input v-model="formData.certificate_info" />
        </el-form-item>
        <el-form-item label="证书有效期">
          <el-date-picker
            v-model="formData.certificate_expiry"
            type="date"
            placeholder="选择日期"
            style="width: 100%"
          />
        </el-form-item>
      </el-form>

      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" @click="handleSubmit">确定</el-button>
      </template>
    </el-dialog>

    <el-dialog v-model="scheduleDialogVisible" :title="scheduleDialogTitle" width="600px">
      <el-form :model="scheduleForm" ref="scheduleFormRef" label-width="120px">
        <el-form-item label="船舶" required>
          <el-select v-model="scheduleForm.ship_id" style="width: 100%">
            <el-option v-for="ship in ships" :key="ship.ship_id" :label="ship.ship_name" :value="ship.ship_id" />
          </el-select>
        </el-form-item>
        <el-form-item label="船员" required>
          <el-select v-model="scheduleForm.crew_id" style="width: 100%">
            <el-option v-for="crew in crews" :key="crew.crew_id" :label="crew.crew_name" :value="crew.crew_id" />
          </el-select>
        </el-form-item>
        <el-form-item label="排班日期" required>
          <el-date-picker
            v-model="scheduleForm.schedule_date"
            type="date"
            placeholder="选择日期"
            style="width: 100%"
          />
        </el-form-item>
        <el-form-item label="班次类型" required>
          <el-select v-model="scheduleForm.shift_type" style="width: 100%">
            <el-option label="白班" value="白班" />
            <el-option label="夜班" value="夜班" />
            <el-option label="全天" value="全天" />
          </el-select>
        </el-form-item>
      </el-form>

      <template #footer>
        <el-button @click="scheduleDialogVisible = false">取消</el-button>
        <el-button type="primary" @click="handleSubmitSchedule">确定</el-button>
      </template>
    </el-dialog>

    <el-dialog v-model="attendanceDialogVisible" :title="attendanceDialogTitle" width="600px">
      <el-form :model="attendanceForm" ref="attendanceFormRef" label-width="120px">
        <el-form-item label="船员" required>
          <el-select v-model="attendanceForm.crew_id" style="width: 100%">
            <el-option v-for="crew in crews" :key="crew.crew_id" :label="crew.crew_name" :value="crew.crew_id" />
          </el-select>
        </el-form-item>
        <el-form-item label="考勤日期" required>
          <el-date-picker
            v-model="attendanceForm.attendance_date"
            type="date"
            placeholder="选择日期"
            style="width: 100%"
          />
        </el-form-item>
        <el-form-item label="出勤状态" required>
          <el-select v-model="attendanceForm.attendance_status" style="width: 100%">
            <el-option label="出勤" value="出勤" />
            <el-option label="缺勤" value="缺勤" />
            <el-option label="迟到" value="迟到" />
            <el-option label="早退" value="早退" />
          </el-select>
        </el-form-item>
      </el-form>

      <template #footer>
        <el-button @click="attendanceDialogVisible = false">取消</el-button>
        <el-button type="primary" @click="handleSubmitAttendance">确定</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, computed } from 'vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import { Plus, Search } from '@element-plus/icons-vue';
import { crewsAPI, shipsAPI } from '../utils/api';
import { useAuthStore } from '../stores/auth';
import { formatDate } from '../utils/format';
import type { Crew, CrewSchedule, CrewAttendance, Ship } from '../types/database';

const authStore = useAuthStore();
const activeTab = ref('crews');

const crews = ref<Crew[]>([]);
const schedules = ref<CrewSchedule[]>([]);
const attendances = ref<CrewAttendance[]>([]);
const ships = ref<Ship[]>([]);

// 搜索查询
const crewSearchQuery = ref('');
const scheduleSearchQuery = ref('');
const attendanceSearchQuery = ref('');
const attendanceStatusFilter = ref('');

// 计算属性：过滤船员
const filteredCrews = computed(() => {
  if (!crewSearchQuery.value) return crews.value;
  const query = crewSearchQuery.value.toLowerCase();
  return crews.value.filter(crew =>
    crew.crew_name.toLowerCase().includes(query) ||
    crew.crew_position.toLowerCase().includes(query)
  );
});

// 计算属性：过滤排班
const filteredSchedules = computed(() => {
  if (!scheduleSearchQuery.value) return schedules.value;
  const query = scheduleSearchQuery.value.toLowerCase();
  return schedules.value.filter(schedule =>
    schedule.ship_name?.toLowerCase().includes(query) ||
    schedule.crew_name?.toLowerCase().includes(query)
  );
});

// 计算属性：过滤考勤
const filteredAttendances = computed(() => {
  let result = attendances.value;
  
  if (attendanceSearchQuery.value) {
    const query = attendanceSearchQuery.value.toLowerCase();
    result = result.filter(attendance =>
      attendance.crew_name?.toLowerCase().includes(query)
    );
  }
  
  if (attendanceStatusFilter.value) {
    result = result.filter(attendance =>
      attendance.attendance_status === attendanceStatusFilter.value
    );
  }
  
  return result;
});

const dialogVisible = ref(false);
const dialogTitle = ref('');
const formData = ref({ crew_name: '', crew_position: '', certificate_info: '', certificate_expiry: null as any });
const editingId = ref<number | null>(null);

const scheduleDialogVisible = ref(false);
const scheduleForm = ref({ ship_id: null as any, crew_id: null as any, schedule_date: new Date(), shift_type: '白班' as any });
const scheduleDialogTitle = ref('新增排班');
const editingScheduleId = ref<number | null>(null);

const attendanceDialogVisible = ref(false);
const attendanceDialogTitle = ref('新增考勤');
const attendanceForm = ref({ crew_id: null as any, attendance_date: new Date(), attendance_status: '出勤' as any });
const editingAttendanceId = ref<number | null>(null);

async function loadCrews() {
  try {
    const response = await crewsAPI.getAll();
    crews.value = response.data;
  } catch (error) {
    console.error('加载船员数据失败:', error);
    ElMessage.error('加载船员数据失败');
  }
}

async function loadSchedules() {
  try {
    const response = await crewsAPI.getAllSchedules();
    schedules.value = response.data;
  } catch (error) {
    console.error('加载排班数据失败:', error);
    ElMessage.error('加载排班数据失败');
  }
}

async function loadAttendances() {
  try {
    const response = await crewsAPI.getAllAttendances();
    attendances.value = response.data;
  } catch (error) {
    console.error('加载考勤数据失败:', error);
    ElMessage.error('加载考勤数据失败');
  }
}

async function loadShips() {
  try {
    const response = await shipsAPI.getAll();
    ships.value = response.data.map((ship: any) => ({
      ship_id: ship.ship_id,
      ship_name: ship.ship_name
    }));
  } catch (error) {
    console.error('加载船舶列表失败:', error);
  }
}

function handleAdd() {
  dialogTitle.value = '新增船员';
  editingId.value = null;
  formData.value = { crew_name: '', crew_position: '', certificate_info: '', certificate_expiry: null };
  dialogVisible.value = true;
}

function handleEdit(crew: Crew) {
  dialogTitle.value = '编辑船员';
  editingId.value = crew.crew_id;
  formData.value = {
    crew_name: crew.crew_name,
    crew_position: crew.crew_position,
    certificate_info: crew.certificate_info || '',
    certificate_expiry: crew.certificate_expiry || null
  };
  dialogVisible.value = true;
}

async function handleDelete(crew: Crew) {
  try {
    await ElMessageBox.confirm(`确定要删除船员 "${crew.crew_name}" 吗？`, '提示', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning'
    });

    await crewsAPI.delete(crew.crew_id);
    ElMessage.success('删除成功');
    loadCrews();
  } catch (error: any) {
    if (error !== 'cancel') {
      console.error('删除船员失败:', error);
      ElMessage.error('删除失败');
    }
  }
}

async function handleSubmit() {
  try {
    const data = {
      ...formData.value,
      certificate_expiry: formData.value.certificate_expiry
        ? new Date(formData.value.certificate_expiry).toISOString().split('T')[0]
        : null
    };

    if (editingId.value) {
      await crewsAPI.update(editingId.value, data);
      ElMessage.success('更新成功');
    } else {
      await crewsAPI.create(data);
      ElMessage.success('添加成功');
    }

    dialogVisible.value = false;
    loadCrews();
  } catch (error: any) {
    ElMessage.error('操作失败');
  }
}

function handleAddSchedule() {
  scheduleForm.value = { ship_id: null, crew_id: null, schedule_date: new Date(), shift_type: '白班' };
  editingScheduleId.value = null;
  scheduleDialogTitle.value = '新增排班';
  scheduleDialogVisible.value = true;
}

async function handleSubmitSchedule() {
  try {
    const data = {
      ...scheduleForm.value,
      schedule_date: new Date(scheduleForm.value.schedule_date).toISOString().split('T')[0]
    };

    if (editingScheduleId.value) {
      await crewsAPI.updateSchedule(editingScheduleId.value, data);
      ElMessage.success('更新成功');
    } else {
      await crewsAPI.createSchedule(data);
      ElMessage.success('添加成功');
    }
    scheduleDialogVisible.value = false;
    loadSchedules();
  } catch (error: any) {
    ElMessage.error('操作失败');
  }
}

function handleEditSchedule(row: CrewSchedule) {
  scheduleForm.value = {
    ship_id: row.ship_id,
    crew_id: row.crew_id,
    schedule_date: new Date(row.schedule_date),
    shift_type: row.shift_type
  } as any;
  editingScheduleId.value = row.schedule_id;
  scheduleDialogTitle.value = '编辑排班';
  scheduleDialogVisible.value = true;
}

async function handleDeleteSchedule(schedule: CrewSchedule) {
  try {
    await ElMessageBox.confirm('确定要删除此排班记录吗？', '提示', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning'
    });

    await crewsAPI.deleteSchedule(schedule.schedule_id);
    ElMessage.success('删除成功');
    loadSchedules();
  } catch (error: any) {
    if (error !== 'cancel') {
      ElMessage.error('删除失败');
    }
  }
}

function handleAddAttendance() {
  attendanceForm.value = { crew_id: null, attendance_date: new Date(), attendance_status: '出勤' };
  editingAttendanceId.value = null;
  attendanceDialogTitle.value = '新增考勤';
  attendanceDialogVisible.value = true;
}

function handleEditAttendance(row: CrewAttendance) {
  attendanceForm.value = {
    crew_id: row.crew_id,
    attendance_date: new Date(row.attendance_date),
    attendance_status: row.attendance_status
  } as any;
  editingAttendanceId.value = row.attendance_id;
  attendanceDialogTitle.value = '编辑考勤';
  attendanceDialogVisible.value = true;
}

async function handleSubmitAttendance() {
  try {
    const data = {
      ...attendanceForm.value,
      attendance_date: new Date(attendanceForm.value.attendance_date).toISOString().split('T')[0]
    };

    if (editingAttendanceId.value) {
      await crewsAPI.updateAttendance(editingAttendanceId.value, data);
      ElMessage.success('更新成功');
    } else {
      await crewsAPI.createAttendance(data);
      ElMessage.success('添加成功');
    }
    attendanceDialogVisible.value = false;
    loadAttendances();
  } catch (error: any) {
    ElMessage.error('操作失败');
  }
}

async function handleDeleteAttendance(attendance: CrewAttendance) {
  try {
    await ElMessageBox.confirm('确定要删除此考勤记录吗？', '提示', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning'
    });

    await crewsAPI.deleteAttendance(attendance.attendance_id);
    ElMessage.success('删除成功');
    loadAttendances();
  } catch (error: any) {
    if (error !== 'cancel') {
      ElMessage.error('删除失败');
    }
  }
}

function getCertificateClass(expiryDate: string) {
  if (!expiryDate) return '';
  const days = Math.floor((new Date(expiryDate).getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24));
  if (days < 0) return 'expired';
  if (days < 30) return 'warning';
  return '';
}

function getAttendanceType(status: string) {
  const map: Record<string, any> = {
    '出勤': 'success',
    '缺勤': 'danger',
    '迟到': 'warning',
    '早退': 'warning'
  };
  return map[status] || '';
}

onMounted(() => {
  loadCrews();
  loadSchedules();
  loadAttendances();
  loadShips();
});
</script>

<style scoped>
.crews-page {
  width: 100%;
}

.page-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 24px;
}

.page-header h2 {
  font-size: 24px;
  font-weight: 600;
  color: #303133;
  margin: 0;
}

.expired {
  color: #f56c6c;
  font-weight: 600;
}

.warning {
  color: #e6a23c;
  font-weight: 600;
}

.search-bar {
  margin-bottom: 16px;
}
</style>
