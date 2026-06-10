<template>
  <div class="ships-page">
    <div class="page-header">
      <h2>船舶管理</h2>
      <el-button
        v-if="authStore.isAdmin()"
        type="primary"
        @click="handleAdd"
      >
        <el-icon><Plus /></el-icon>
        新增船舶
      </el-button>
    </div>

    <div class="search-bar">
      <el-input
        v-model="searchQuery"
        placeholder="搜索船舶名称或IMO编号"
        clearable
        @input="handleSearch"
        style="width: 300px"
      >
        <template #prefix>
          <el-icon><Search /></el-icon>
        </template>
      </el-input>

      <el-select v-model="statusFilter" placeholder="船舶状态" clearable @change="loadShips" style="width: 150px">
        <el-option label="在航" value="在航" />
        <el-option label="在港" value="在港" />
        <el-option label="维修" value="维修" />
      </el-select>
    </div>

    <div class="ships-grid">
      <div v-for="ship in ships" :key="ship.ship_id" class="ship-card">
        <div class="ship-card-header">
          <div class="ship-name">{{ ship.ship_name }}</div>
          <el-tag :type="getStatusType(ship.ship_status)" size="small">
            {{ ship.ship_status }}
          </el-tag>
        </div>

        <div class="ship-info">
          <div class="info-item">
            <span class="label">IMO编号:</span>
            <span class="value">{{ ship.imo_number }}</span>
          </div>
          <div class="info-item">
            <span class="label">船舶类型:</span>
            <span class="value">{{ ship.ship_type }}</span>
          </div>
          <div class="info-item">
            <span class="label">总吨位:</span>
            <span class="value">{{ ship.gross_tonnage || '-' }} 吨</span>
          </div>
          <div class="info-item">
            <span class="label">建造年份:</span>
            <span class="value">{{ ship.build_year || '-' }}</span>
          </div>
        </div>

        <div class="ship-actions">
          <el-button size="small" @click="handleViewDetail(ship)">
            <el-icon><View /></el-icon>
            详情
          </el-button>
          <el-button v-if="authStore.isAdmin()" size="small" type="primary" @click="handleEdit(ship)">
            <el-icon><Edit /></el-icon>
            编辑
          </el-button>
          <el-button v-if="authStore.isAdmin()" size="small" type="danger" @click="handleDelete(ship)">
            <el-icon><Delete /></el-icon>
            删除
          </el-button>
        </div>
      </div>

      <el-empty v-if="ships.length === 0" description="暂无船舶数据" />
    </div>

    <el-dialog
      v-model="dialogVisible"
      :title="dialogTitle"
      width="700px"
      :close-on-click-modal="false"
    >
      <el-form :model="formData" :rules="rules" ref="formRef" label-width="100px">
        <el-row :gutter="20">
          <el-col :span="12">
            <el-form-item label="船舶名称" prop="ship_name">
              <el-input v-model="formData.ship_name" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="IMO编号" prop="imo_number">
              <el-input v-model="formData.imo_number" />
            </el-form-item>
          </el-col>
        </el-row>

        <el-row :gutter="20">
          <el-col :span="12">
            <el-form-item label="船舶类型" prop="ship_type">
              <el-input v-model="formData.ship_type" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="船舶状态" prop="ship_status">
              <el-select v-model="formData.ship_status" style="width: 100%">
                <el-option label="在航" value="在航" />
                <el-option label="在港" value="在港" />
                <el-option label="维修" value="维修" />
              </el-select>
            </el-form-item>
          </el-col>
        </el-row>

        <el-row :gutter="20">
          <el-col :span="12">
            <el-form-item label="总吨位">
              <el-input-number v-model="formData.gross_tonnage" :min="0" style="width: 100%" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="船舶长度">
              <el-input-number v-model="formData.ship_length" :min="0" style="width: 100%" />
            </el-form-item>
          </el-col>
        </el-row>

        <el-row :gutter="20">
          <el-col :span="12">
            <el-form-item label="船舶宽度">
              <el-input-number v-model="formData.ship_width" :min="0" style="width: 100%" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="吃水深度">
              <el-input-number v-model="formData.draft_depth" :min="0" style="width: 100%" />
            </el-form-item>
          </el-col>
        </el-row>

        <el-row :gutter="20">
          <el-col :span="12">
            <el-form-item label="建造年份">
              <el-input-number v-model="formData.build_year" :min="1900" :max="new Date().getFullYear()" style="width: 100%" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="船旗国">
              <el-input v-model="formData.flag_country" />
            </el-form-item>
          </el-col>
        </el-row>
      </el-form>

      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" @click="handleSubmit" :loading="submitting">
          确定
        </el-button>
      </template>
    </el-dialog>

    <el-dialog
      v-model="detailVisible"
      title="船舶详情"
      width="900px"
    >
      <el-tabs v-model="activeTab">
        <el-tab-pane label="基本信息" name="basic">
          <el-descriptions :column="2" border>
            <el-descriptions-item label="船舶名称">{{ currentShip?.ship_name }}</el-descriptions-item>
            <el-descriptions-item label="IMO编号">{{ currentShip?.imo_number }}</el-descriptions-item>
            <el-descriptions-item label="船舶类型">{{ currentShip?.ship_type }}</el-descriptions-item>
            <el-descriptions-item label="船舶状态">
              <el-tag :type="getStatusType(currentShip?.ship_status || '')">
                {{ currentShip?.ship_status }}
              </el-tag>
            </el-descriptions-item>
            <el-descriptions-item label="总吨位">{{ currentShip?.gross_tonnage || '-' }} 吨</el-descriptions-item>
            <el-descriptions-item label="船舶长度">{{ currentShip?.ship_length || '-' }} 米</el-descriptions-item>
            <el-descriptions-item label="船舶宽度">{{ currentShip?.ship_width || '-' }} 米</el-descriptions-item>
            <el-descriptions-item label="吃水深度">{{ currentShip?.draft_depth || '-' }} 米</el-descriptions-item>
            <el-descriptions-item label="建造年份">{{ currentShip?.build_year || '-' }}</el-descriptions-item>
            <el-descriptions-item label="船旗国">{{ currentShip?.flag_country || '-' }}</el-descriptions-item>
          </el-descriptions>
        </el-tab-pane>

        <el-tab-pane label="维护记录" name="maintenance">
          <div class="maintenance-section">
            <div style="display:flex; gap:12px; margin-bottom:12px; align-items:center;">
              <el-input v-model="maintenanceQuery.type" placeholder="按维护类型查询" clearable style="width:220px" />
              <el-date-picker v-model="maintenanceQuery.range" type="datetimerange" range-separator="至" start-placeholder="开始时间" end-placeholder="结束时间" style="width:420px" />
              <el-button type="primary" @click="loadMaintenance">查询</el-button>
              <el-button @click="resetMaintenanceFilter">重置</el-button>
              <el-tooltip content="开始时间与结束时间用于筛选维护记录的时间范围，均为包含边界" placement="top">
                <el-icon style="color:#909399"><InfoFilled /></el-icon>
              </el-tooltip>
            </div>
            <el-button
              v-if="authStore.isAdmin()"
              type="primary"
              size="small"
              @click="handleAddMaintenance"
              style="margin-bottom: 16px"
            >
              添加维护记录
            </el-button>

            <el-timeline>
              <el-timeline-item
                v-for="record in maintenanceRecords"
                :key="record.maintenance_id"
                :timestamp="formatDateTime(record.maintenance_date)"
                placement="top"
              >
                <el-card>
                  <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px;">
                    <h4 style="margin: 0;">{{ record.maintenance_type }}</h4>
                    <div style="display:flex; gap:8px;">
                      <el-button 
                        v-if="authStore.isAdmin()" 
                        size="small" 
                        type="primary" 
                        :icon="Edit"
                        @click="handleEditMaintenance(record)"
                      >
                        编辑
                      </el-button>
                      <el-button 
                        v-if="authStore.isAdmin()" 
                        size="small" 
                        type="danger" 
                        :icon="Delete"
                        @click="handleDeleteMaintenance(record)"
                      >
                        删除
                      </el-button>
                    </div>
                  </div>
                  <p>{{ record.maintenance_description }}</p>
                  <p class="cost">费用: ¥{{ record.maintenance_cost || 0 }}</p>
                </el-card>
              </el-timeline-item>
            </el-timeline>

            <el-empty v-if="maintenanceRecords.length === 0" description="暂无维护记录" />
          </div>
        </el-tab-pane>

        <el-tab-pane label="证书管理" name="certificates">
          <div class="certificates-section">
            <div style="display:flex; gap:12px; margin-bottom:12px; align-items:center;">
              <el-input v-model="certificateQuery.type" placeholder="按证书类型查询" clearable style="width:220px" />
              <el-date-picker v-model="certificateQuery.range" type="daterange" range-separator="至" start-placeholder="失效开始" end-placeholder="失效结束" style="width:420px" />
              <el-button type="primary" @click="loadCertificates">查询</el-button>
              <el-button @click="resetCertificateFilter">重置</el-button>
              <el-tooltip content="失效开始与失效结束用于筛选证书的失效日期范围，均为包含边界" placement="top">
                <el-icon style="color:#909399"><InfoFilled /></el-icon>
              </el-tooltip>
            </div>
            <el-button
              v-if="authStore.isAdmin()"
              type="primary"
              size="small"
              @click="handleAddCertificate"
              style="margin-bottom: 16px"
            >
              添加证书
            </el-button>

            <el-table :data="certificates" border>
              <el-table-column prop="certificate_type" label="证书类型" />
              <el-table-column label="颁发日期">
                <template #default="{ row }">
                  {{ formatDate(row.issue_date) }}
                </template>
              </el-table-column>
              <el-table-column label="失效日期">
                <template #default="{ row }">
                  <span :class="getCertificateClass(row.expiry_date)">
                    {{ formatDate(row.expiry_date) }}
                  </span>
                </template>
              </el-table-column>
              <el-table-column label="状态" width="100">
                <template #default="{ row }">
                  <el-tag :type="getCertificateStatus(row.expiry_date).type">
                    {{ getCertificateStatus(row.expiry_date).text }}
                  </el-tag>
                </template>
              </el-table-column>
              <el-table-column label="操作" width="180" v-if="authStore.isAdmin()">
                <template #default="{ row }">
                  <el-button 
                    size="small" 
                    type="primary" 
                    :icon="Edit"
                    @click="handleEditCertificate(row)"
                    style="margin-right:8px"
                  >
                    编辑
                  </el-button>
                  <el-button 
                    size="small" 
                    type="danger" 
                    :icon="Delete"
                    @click="handleDeleteCertificate(row)"
                  >
                    删除
                  </el-button>
                </template>
              </el-table-column>
            </el-table>

            <el-empty v-if="certificates.length === 0" description="暂无证书" />
          </div>
        </el-tab-pane>
      </el-tabs>
    </el-dialog>

    <el-dialog
      v-model="maintenanceDialogVisible"
      title="添加维护记录"
      width="600px"
    >
      <el-form :model="maintenanceForm" ref="maintenanceFormRef" label-width="100px">
        <el-form-item label="维护类型" required>
          <el-input v-model="maintenanceForm.maintenance_type" />
        </el-form-item>
        <el-form-item label="维护日期" required>
          <el-date-picker
            v-model="maintenanceForm.maintenance_date"
            type="datetime"
            placeholder="选择日期时间"
            style="width: 100%"
          />
        </el-form-item>
        <el-form-item label="维护描述">
          <el-input v-model="maintenanceForm.maintenance_description" type="textarea" :rows="3" />
        </el-form-item>
        <el-form-item label="维护费用">
          <el-input-number v-model="maintenanceForm.maintenance_cost" :min="0" style="width: 100%" />
        </el-form-item>
      </el-form>

      <template #footer>
        <el-button @click="maintenanceDialogVisible = false">取消</el-button>
        <el-button type="primary" @click="handleSubmitMaintenance">确定</el-button>
      </template>
    </el-dialog>

    <el-dialog
      v-model="certificateDialogVisible"
      title="添加证书"
      width="600px"
    >
      <el-form :model="certificateForm" ref="certificateFormRef" :rules="certificateRules" label-width="120px">
        <el-form-item label="证书类型" prop="certificate_type">
          <el-input v-model="certificateForm.certificate_type" placeholder="请输入证书类型" />
        </el-form-item>
        <el-form-item label="颁发日期" prop="issue_date">
          <el-date-picker
            v-model="certificateForm.issue_date"
            type="date"
            placeholder="选择颁发日期"
            style="width: 100%"
            :disabledDate="(time: Date) => time.getTime() > Date.now()"
          />
        </el-form-item>
        <el-form-item label="失效日期" prop="expiry_date">
          <el-date-picker
            v-model="certificateForm.expiry_date"
            type="date"
            placeholder="选择失效日期"
            style="width: 100%"
            :disabledDate="disableExpiryDate"
          />
        </el-form-item>
        <el-form-item label="提前提醒天数" prop="reminder_days">
          <el-input-number v-model="certificateForm.reminder_days" :min="0" :max="365" style="width: 100%" />
        </el-form-item>
      </el-form>

      <template #footer>
        <el-button @click="certificateDialogVisible = false">取消</el-button>
        <el-button type="primary" @click="handleSubmitCertificate">确定</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue';
import { ElMessage, ElMessageBox, type FormInstance, type FormRules } from 'element-plus';
import { Plus, Search, View, Edit, Delete, InfoFilled } from '@element-plus/icons-vue';
import { shipsAPI } from '../utils/api';
import { useAuthStore } from '../stores/auth';
import { formatDateTime, formatDate } from '../utils/format';
import type { Ship, ShipMaintenanceRecord, ShipCertificate } from '../types/database';

const authStore = useAuthStore();

const ships = ref<Ship[]>([]);
const searchQuery = ref('');
const statusFilter = ref('');

const dialogVisible = ref(false);
const dialogTitle = ref('');
const formRef = ref<FormInstance>();
const submitting = ref(false);
const editingId = ref<number | null>(null);

const formData = ref<Partial<Ship>>({
  ship_name: '',
  imo_number: '',
  ship_type: '',
  ship_status: '在港',
  gross_tonnage: undefined,
  ship_length: undefined,
  ship_width: undefined,
  draft_depth: undefined,
  build_year: undefined,
  flag_country: ''
});

const rules: FormRules = {
  ship_name: [{ required: true, message: '请输入船舶名称', trigger: 'blur' }],
  imo_number: [
    { required: true, message: '请输入IMO编号', trigger: 'blur' },
    {
      validator: (_rule: any, value: string, callback: Function) => {
        if (!value) {
          callback(new Error('请输入IMO编号'));
        } else if (!/^\d{7}$/.test(String(value))) {
          callback(new Error('输入了非法的IMO号'));
        } else {
          callback();
        }
      },
      trigger: 'blur'
    }
  ],
  ship_type: [{ required: true, message: '请输入船舶类型', trigger: 'blur' }],
  ship_status: [{ required: true, message: '请选择船舶状态', trigger: 'change' }]
};

const detailVisible = ref(false);
const currentShip = ref<Ship | null>(null);
const activeTab = ref('basic');
const maintenanceRecords = ref<ShipMaintenanceRecord[]>([]);
const certificates = ref<ShipCertificate[]>([]);
const maintenanceQuery = ref<{ type?: string; range?: [Date, Date] | null }>({ type: '', range: null });
const certificateQuery = ref<{ type?: string; range?: [Date, Date] | null }>({ type: '', range: null });

const maintenanceDialogVisible = ref(false);
const maintenanceFormRef = ref<FormInstance>();
const maintenanceForm = ref({
  maintenance_type: '',
  maintenance_date: new Date(),
  maintenance_description: '',
  maintenance_cost: 0
});
const editingMaintenanceId = ref<number | null>(null);

const certificateDialogVisible = ref(false);
const certificateFormRef = ref<FormInstance>();
const certificateForm = ref({
  certificate_type: '',
  issue_date: new Date(),
  expiry_date: new Date(),
  reminder_days: 30
});
const editingCertificateId = ref<number | null>(null);

// 证书表单验证规则
const certificateRules: FormRules = {
  certificate_type: [{ required: true, message: '请输入证书类型', trigger: 'blur' }],
  issue_date: [{ required: true, message: '请选择颁发日期', trigger: 'change' }],
  expiry_date: [
    { required: true, message: '请选择失效日期', trigger: 'change' },
    {
      validator: (_rule, value, callback) => {
        if (value && certificateForm.value.issue_date) {
          const issueTime = new Date(certificateForm.value.issue_date).getTime();
          const expiryTime = new Date(value).getTime();
          if (expiryTime <= issueTime) {
            callback(new Error('失效日期必须晚于颁发日期'));
          } else {
            callback();
          }
        } else {
          callback();
        }
      },
      trigger: 'change'
    }
  ],
  reminder_days: [{ required: true, message: '请输入提醒天数', trigger: 'blur' }]
};

// 禁用失效日期选择器的日期
function disableExpiryDate(time: Date) {
  if (certificateForm.value.issue_date) {
    return time.getTime() <= new Date(certificateForm.value.issue_date).getTime();
  }
  return false;
}

async function loadShips() {
  try {
    const params: any = {};
    if (statusFilter.value) {
      params.status = statusFilter.value;
    }
    if (searchQuery.value) {
      params.search = searchQuery.value;
    }

    const response = await shipsAPI.getAll(params);
    ships.value = response.data;
  } catch (error) {
    console.error('加载船舶数据失败:', error);
    ElMessage.error('加载船舶数据失败');
  }
}

function handleSearch() {
  loadShips();
}

function handleAdd() {
  dialogTitle.value = '新增船舶';
  editingId.value = null;
  formData.value = {
    ship_name: '',
    imo_number: '',
    ship_type: '',
    ship_status: '在港',
    gross_tonnage: undefined,
    ship_length: undefined,
    ship_width: undefined,
    draft_depth: undefined,
    build_year: undefined,
    flag_country: ''
  };
  dialogVisible.value = true;
}

function handleEdit(ship: Ship) {
  dialogTitle.value = '编辑船舶';
  editingId.value = ship.ship_id;
  formData.value = { ...ship };
  dialogVisible.value = true;
}

async function handleDelete(ship: Ship) {
  try {
    await ElMessageBox.confirm(`确定要删除船舶 "${ship.ship_name}" 吗？`, '提示', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning'
    });

    await shipsAPI.delete(ship.ship_id);
    ElMessage.success('删除成功');
    loadShips();
  } catch (error: any) {
    if (error !== 'cancel') {
      console.error('删除船舶失败:', error);
      ElMessage.error('删除失败');
    }
  }
}

async function handleSubmit() {
  if (!formRef.value) return;

  await formRef.value.validate(async (valid) => {
    if (!valid) return;

    submitting.value = true;

    try {
      if (editingId.value) {
        await shipsAPI.update(editingId.value, formData.value);
        ElMessage.success('更新成功');
      } else {
        await shipsAPI.create(formData.value);
        ElMessage.success('添加成功');
      }

      dialogVisible.value = false;
      loadShips();
    } catch (error: any) {
      console.error('操作失败:', error);
      ElMessage.error(error.response?.data?.message || '操作失败');
    } finally {
      submitting.value = false;
    }
  });
}

async function handleViewDetail(ship: Ship) {
  currentShip.value = ship;
  detailVisible.value = true;
  activeTab.value = 'basic';

  try {
    const [maintenanceRes, certificatesRes] = await Promise.all([
      shipsAPI.getMaintenanceRecords(ship.ship_id, buildMaintenanceParams()),
      shipsAPI.getCertificates(ship.ship_id, buildCertificateParams())
    ]);

    maintenanceRecords.value = maintenanceRes.data || [];
    certificates.value = certificatesRes.data || [];
  } catch (error) {
    console.error('加载详情失败:', error);
    ElMessage.error('加载详情失败');
  }
}

function buildMaintenanceParams() {
  const params: any = {};
  if (maintenanceQuery.value.type) params.type = maintenanceQuery.value.type;
  if (maintenanceQuery.value.range && maintenanceQuery.value.range.length === 2) {
    params.start = maintenanceQuery.value.range[0]?.toISOString();
    params.end = maintenanceQuery.value.range[1]?.toISOString();
  }
  return params;
}

function buildCertificateParams() {
  const params: any = {};
  if (certificateQuery.value.type) params.type = certificateQuery.value.type;
  if (certificateQuery.value.range && certificateQuery.value.range.length === 2) {
    params.expiry_start = certificateQuery.value.range[0]?.toISOString().split('T')[0];
    params.expiry_end = certificateQuery.value.range[1]?.toISOString().split('T')[0];
  }
  return params;
}

async function loadMaintenance() {
  if (!currentShip.value) return;
  const res = await shipsAPI.getMaintenanceRecords(currentShip.value.ship_id, buildMaintenanceParams());
  maintenanceRecords.value = res.data || [];
}

async function loadCertificates() {
  if (!currentShip.value) return;
  const res = await shipsAPI.getCertificates(currentShip.value.ship_id, buildCertificateParams());
  certificates.value = res.data || [];
}

function resetMaintenanceFilter() {
  maintenanceQuery.value = { type: '', range: null };
  loadMaintenance();
}

function resetCertificateFilter() {
  certificateQuery.value = { type: '', range: null };
  loadCertificates();
}

function handleAddMaintenance() {
  maintenanceForm.value = {
    maintenance_type: '',
    maintenance_date: new Date(),
    maintenance_description: '',
    maintenance_cost: 0
  };
  editingMaintenanceId.value = null;
  maintenanceDialogVisible.value = true;
}

function handleEditMaintenance(record: ShipMaintenanceRecord) {
  maintenanceForm.value = {
    maintenance_type: record.maintenance_type,
    maintenance_date: new Date(record.maintenance_date),
    maintenance_description: record.maintenance_description || '',
    maintenance_cost: record.maintenance_cost || 0
  };
  editingMaintenanceId.value = record.maintenance_id;
  maintenanceDialogVisible.value = true;
}

async function handleSubmitMaintenance() {
  if (!currentShip.value || !maintenanceFormRef.value) return;

  await maintenanceFormRef.value.validate(async (valid) => {
    if (valid) {
      try {
        // 格式化日期
        const data = {
          ...maintenanceForm.value,
          maintenance_date: maintenanceForm.value.maintenance_date instanceof Date
            ? maintenanceForm.value.maintenance_date.toISOString()
            : maintenanceForm.value.maintenance_date
        };
        
        if (editingMaintenanceId.value) {
          await shipsAPI.updateMaintenanceRecord(editingMaintenanceId.value, data);
          ElMessage.success('更新成功');
        } else {
          await shipsAPI.addMaintenanceRecord(currentShip.value!.ship_id, data);
          ElMessage.success('添加成功');
        }
        maintenanceDialogVisible.value = false;
        handleViewDetail(currentShip.value!);
      } catch (error: any) {
        console.error('添加维护记录失败:', error);
        ElMessage.error(error.response?.data?.message || '添加失败');
      }
    }
  });
}

async function handleDeleteMaintenance(record: ShipMaintenanceRecord) {
  try {
    await ElMessageBox.confirm('确定要删除此维护记录吗？', '提示', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning'
    });

    await shipsAPI.deleteMaintenanceRecord(record.maintenance_id);
    ElMessage.success('删除成功');
    if (currentShip.value) {
      handleViewDetail(currentShip.value);
    }
  } catch (error: any) {
    if (error !== 'cancel') {
      console.error('删除维护记录失败:', error);
      ElMessage.error('删除失败');
    }
  }
}

function handleAddCertificate() {
  certificateForm.value = {
    certificate_type: '',
    issue_date: new Date(),
    expiry_date: new Date(),
    reminder_days: 30
  };
  editingCertificateId.value = null;
  certificateDialogVisible.value = true;
}

function handleEditCertificate(row: ShipCertificate) {
  certificateForm.value = {
    certificate_type: row.certificate_type,
    issue_date: new Date(row.issue_date),
    expiry_date: new Date(row.expiry_date),
    reminder_days: row.reminder_days || 30
  };
  editingCertificateId.value = row.certificate_id;
  certificateDialogVisible.value = true;
}

async function handleSubmitCertificate() {
  if (!currentShip.value || !certificateFormRef.value) return;

  await certificateFormRef.value.validate(async (valid) => {
    if (valid) {
      try {
        const data = {
          certificate_type: certificateForm.value.certificate_type,
          issue_date: certificateForm.value.issue_date instanceof Date 
            ? certificateForm.value.issue_date.toISOString().split('T')[0]
            : certificateForm.value.issue_date,
          expiry_date: certificateForm.value.expiry_date instanceof Date
            ? certificateForm.value.expiry_date.toISOString().split('T')[0]
            : certificateForm.value.expiry_date,
          reminder_days: certificateForm.value.reminder_days
        };

        if (editingCertificateId.value) {
          await shipsAPI.updateCertificate(editingCertificateId.value, data);
          ElMessage.success('更新成功');
        } else {
          await shipsAPI.addCertificate(currentShip.value!.ship_id, data);
          ElMessage.success('添加成功');
        }
        certificateDialogVisible.value = false;
        handleViewDetail(currentShip.value!);
      } catch (error: any) {
        console.error('添加证书失败:', error);
        ElMessage.error(error.response?.data?.message || '添加失败');
      }
    }
  });
}

async function handleDeleteCertificate(certificate: ShipCertificate) {
  try {
    await ElMessageBox.confirm('确定要删除此证书吗？', '提示', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning'
    });

    await shipsAPI.deleteCertificate(certificate.certificate_id);
    ElMessage.success('删除成功');
    if (currentShip.value) {
      handleViewDetail(currentShip.value);
    }
  } catch (error: any) {
    if (error !== 'cancel') {
      console.error('删除证书失败:', error);
      ElMessage.error('删除失败');
    }
  }
}

function getStatusType(status: string) {
  const map: Record<string, any> = {
    '在航': 'success',
    '在港': '',
    '维修': 'danger'
  };
  return map[status] || '';
}

function getCertificateClass(expiryDate: string) {
  const days = Math.floor((new Date(expiryDate).getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24));
  if (days < 0) return 'expired';
  if (days < 30) return 'warning';
  return '';
}

function getCertificateStatus(expiryDate: string) {
  const days = Math.floor((new Date(expiryDate).getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24));
  if (days < 0) return { type: 'danger', text: '已过期' };
  if (days < 30) return { type: 'warning', text: '即将到期' };
  return { type: 'success', text: '正常' };
}

onMounted(() => {
  loadShips();
});
</script>

<style scoped>
.ships-page {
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

.search-bar {
  display: flex;
  gap: 16px;
  margin-bottom: 24px;
}

.ships-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(350px, 1fr));
  gap: 24px;
}

.ship-card {
  background: white;
  border-radius: 12px;
  padding: 20px;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.08);
  transition: all 0.3s;
}

.ship-card:hover {
  transform: translateY(-4px);
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.12);
}

.ship-card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 16px;
  padding-bottom: 16px;
  border-bottom: 1px solid #f0f0f0;
}

.ship-name {
  font-size: 18px;
  font-weight: 600;
  color: #303133;
}

.ship-info {
  margin-bottom: 16px;
}

.info-item {
  display: flex;
  justify-content: space-between;
  padding: 8px 0;
  font-size: 14px;
}

.info-item .label {
  color: #909399;
}

.info-item .value {
  color: #303133;
  font-weight: 500;
}

.ship-actions {
  display: flex;
  gap: 8px;
}

.ship-actions .el-button {
  flex: 1;
}

.maintenance-section,
.certificates-section {
  min-height: 300px;
}

.cost {
  color: #f56c6c;
  font-weight: 600;
  margin-top: 8px;
}

.expired {
  color: #f56c6c;
  font-weight: 600;
}

.warning {
  color: #e6a23c;
  font-weight: 600;
}
</style>
