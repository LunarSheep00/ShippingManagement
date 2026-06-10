<template>
  <div class="cargos-page">
    <div class="page-header">
      <h2>货物管理</h2>
      <el-button v-if="authStore.isAdmin()" type="primary" @click="handleAddCargo">
        <el-icon><Plus /></el-icon>
        新增货物
      </el-button>
    </div>

    <el-tabs v-model="activeTab">
      <el-tab-pane label="货物列表" name="cargos">
        <!-- 搜索栏 -->
        <div class="search-bar">
          <el-input
            v-model="cargoSearchQuery"
            placeholder="搜索货物名称或类型"
            clearable
            style="width: 300px"
          >
            <template #prefix>
              <el-icon><Search /></el-icon>
            </template>
          </el-input>
        </div>

        <el-table :data="filteredCargos" border style="width: 100%">
          <el-table-column prop="cargo_id" label="货物ID" width="100" />
          <el-table-column prop="cargo_name" label="货物名称" />
          <el-table-column prop="cargo_type" label="货物类型" />
          <el-table-column prop="cargo_weight" label="重量(吨)" />
          <el-table-column prop="cargo_volume" label="体积(m³)" />
          <el-table-column label="操作" width="200" v-if="authStore.isAdmin()">
            <template #default="{ row }">
              <el-button size="small" type="primary" @click="handleEditCargo(row)">编辑</el-button>
              <el-button size="small" type="danger" @click="handleDeleteCargo(row)">删除</el-button>
            </template>
          </el-table-column>
        </el-table>
      </el-tab-pane>

      <el-tab-pane label="运输订单" name="orders">
        <!-- 搜索栏 -->
        <div class="search-bar">
          <el-input
            v-model="orderSearchQuery"
            placeholder="搜索订单ID、发货人或收货人"
            clearable
            style="width: 300px"
          >
            <template #prefix>
              <el-icon><Search /></el-icon>
            </template>
          </el-input>
          
          <el-select v-model="orderStatusFilter" placeholder="订单状态" clearable style="width: 150px; margin-left: 10px;">
            <el-option label="待发运" value="待发运" />
            <el-option label="运输中" value="运输中" />
            <el-option label="已送达" value="已送达" />
          </el-select>

          <el-button v-if="authStore.isAdmin()" type="primary" @click="handleAddOrder" style="margin-left: 10px;">
            <el-icon><Plus /></el-icon>
            新增订单
          </el-button>
        </div>

        <el-table :data="filteredOrders" border style="width: 100%">
          <el-table-column prop="order_id" label="订单ID" width="100" />
          <el-table-column label="订单日期" width="180">
            <template #default="{ row }">
              {{ formatDateTime(row.order_date) }}
            </template>
          </el-table-column>
          <el-table-column prop="shipper" label="发货人" />
          <el-table-column prop="consignee" label="收货人" />
          <el-table-column prop="freight_amount" label="运费" />
          <el-table-column prop="transport_status" label="状态" width="120">
            <template #default="{ row }">
              <el-tag :type="getOrderStatusType(row.transport_status)">
                {{ row.transport_status }}
              </el-tag>
            </template>
          </el-table-column>
          <el-table-column label="操作" width="280" v-if="authStore.isAdmin()">
            <template #default="{ row }">
              <el-button size="small" @click="handleViewOrder(row)">详情</el-button>
              <el-button size="small" type="primary" @click="handleEditOrder(row)">编辑</el-button>
              <el-button size="small" type="danger" @click="handleDeleteOrder(row)">删除</el-button>
            </template>
          </el-table-column>
        </el-table>
      </el-tab-pane>
    </el-tabs>

    <!-- 货物表单对话框 -->
    <el-dialog v-model="cargoDialogVisible" :title="cargoDialogTitle" width="600px">
      <el-form :model="cargoForm" ref="cargoFormRef" label-width="100px">
        <el-form-item label="货物名称" required>
          <el-input v-model="cargoForm.cargo_name" />
        </el-form-item>
        <el-form-item label="货物类型" required>
          <el-select v-model="cargoForm.cargo_type" style="width: 100%">
            <el-option label="集装箱" value="集装箱" />
            <el-option label="散货" value="散货" />
            <el-option label="液体" value="液体" />
          </el-select>
        </el-form-item>
        <el-form-item label="货物重量">
          <el-input-number v-model="cargoForm.cargo_weight" :min="0" style="width: 100%" />
        </el-form-item>
        <el-form-item label="货物体积">
          <el-input-number v-model="cargoForm.cargo_volume" :min="0" style="width: 100%" />
        </el-form-item>
      </el-form>

      <template #footer>
        <el-button @click="cargoDialogVisible = false">取消</el-button>
        <el-button type="primary" @click="handleSubmitCargo">确定</el-button>
      </template>
    </el-dialog>

    <!-- 订单表单对话框 -->
    <el-dialog v-model="orderDialogVisible" :title="orderDialogTitle" width="700px">
      <el-form :model="orderForm" ref="orderFormRef" label-width="100px">
        <el-form-item label="承运船舶" required>
          <el-select v-model="orderForm.ship_id" style="width: 100%">
            <el-option v-for="ship in ships" :key="ship.ship_id" :label="ship.ship_name" :value="ship.ship_id" />
          </el-select>
        </el-form-item>
        <el-form-item label="选择货物" required>
          <el-select v-model="orderForm.cargo_ids" multiple placeholder="请选择货物" style="width: 100%">
            <el-option 
              v-for="cargo in cargos" 
              :key="cargo.cargo_id" 
              :label="`${cargo.cargo_name} (${cargo.cargo_type})`" 
              :value="cargo.cargo_id" 
            />
          </el-select>
          <div style="color: #909399; font-size: 12px; margin-top: 4px;">
            可以选择多个货物
          </div>
        </el-form-item>
        <el-form-item label="发货人" required>
          <el-input v-model="orderForm.shipper" />
        </el-form-item>
        <el-form-item label="收货人" required>
          <el-input v-model="orderForm.consignee" />
        </el-form-item>
        <el-form-item label="运费金额">
          <el-input-number v-model="orderForm.freight_amount" :min="0" style="width: 100%" />
        </el-form-item>
        <el-form-item label="运输状态" required>
          <el-select v-model="orderForm.transport_status" style="width: 100%">
            <el-option label="待发运" value="待发运" />
            <el-option label="运输中" value="运输中" />
            <el-option label="已送达" value="已送达" />
          </el-select>
        </el-form-item>
        <el-form-item label="跟踪信息">
          <el-input v-model="orderForm.tracking_info" type="textarea" :rows="3" />
        </el-form-item>
      </el-form>

      <template #footer>
        <el-button @click="orderDialogVisible = false">取消</el-button>
        <el-button type="primary" @click="handleSubmitOrder">确定</el-button>
      </template>
    </el-dialog>

    <!-- 订单详情对话框 -->
    <el-dialog v-model="orderDetailVisible" title="订单详情" width="800px">
      <el-descriptions :column="2" border v-if="currentOrder">
        <el-descriptions-item label="订单ID">{{ currentOrder.order_id }}</el-descriptions-item>
        <el-descriptions-item label="订单日期">{{ formatDateTime(currentOrder.order_date) }}</el-descriptions-item>
        <el-descriptions-item label="发货人">{{ currentOrder.shipper }}</el-descriptions-item>
        <el-descriptions-item label="收货人">{{ currentOrder.consignee }}</el-descriptions-item>
        <el-descriptions-item label="运费金额">¥{{ currentOrder.freight_amount || 0 }}</el-descriptions-item>
        <el-descriptions-item label="运输状态">
          <el-tag :type="getOrderStatusType(currentOrder.transport_status)">
            {{ currentOrder.transport_status }}
          </el-tag>
        </el-descriptions-item>
        <el-descriptions-item label="跟踪信息" :span="2">
          {{ currentOrder.tracking_info || '-' }}
        </el-descriptions-item>
      </el-descriptions>

      <el-divider>关联货物</el-divider>

      <el-table :data="orderCargos" border style="width: 100%">
        <el-table-column prop="cargo_id" label="货物ID" width="100" />
        <el-table-column prop="cargo_name" label="货物名称" />
        <el-table-column prop="cargo_type" label="货物类型" />
        <el-table-column prop="cargo_weight" label="重量(吨)" />
        <el-table-column prop="cargo_volume" label="体积(m³)" />
      </el-table>

      <el-empty v-if="orderCargos.length === 0" description="该订单暂无关联货物" />
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, computed } from 'vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import { Plus, Search } from '@element-plus/icons-vue';
import { cargosAPI, shipsAPI } from '../utils/api';
import { useAuthStore } from '../stores/auth';
import { formatDateTime } from '../utils/format';
import type { Cargo, TransportOrder, Ship } from '../types/database';

const authStore = useAuthStore();
const activeTab = ref('cargos');

const cargos = ref<Cargo[]>([]);
const orders = ref<TransportOrder[]>([]);
const ships = ref<Ship[]>([]);

// 搜索状态
const cargoSearchQuery = ref('');
const orderSearchQuery = ref('');
const orderStatusFilter = ref('');

// 货物对话框
const cargoDialogVisible = ref(false);
const cargoDialogTitle = ref('');
const cargoForm = ref({ cargo_name: '', cargo_type: '', cargo_weight: 0, cargo_volume: 0 });
const editingCargoId = ref<number | null>(null);

// 订单对话框
const orderDialogVisible = ref(false);
const orderDialogTitle = ref('');
const orderForm = ref({
  ship_id: null as number | null,
  cargo_ids: [] as number[],
  shipper: '',
  consignee: '',
  freight_amount: 0,
  transport_status: '待发运' as '待发运' | '运输中' | '已送达',
  tracking_info: ''
});
const editingOrderId = ref<number | null>(null);

// 订单详情对话框
const orderDetailVisible = ref(false);
const currentOrder = ref<TransportOrder | null>(null);
const orderCargos = ref<Cargo[]>([]);

// 计算属性：过滤货物
const filteredCargos = computed(() => {
  if (!cargoSearchQuery.value) return cargos.value;
  const query = cargoSearchQuery.value.toLowerCase();
  return cargos.value.filter(cargo =>
    cargo.cargo_name.toLowerCase().includes(query) ||
    cargo.cargo_type.toLowerCase().includes(query)
  );
});

// 计算属性：过滤订单
const filteredOrders = computed(() => {
  let result = orders.value;
  
  if (orderSearchQuery.value) {
    const query = orderSearchQuery.value.toLowerCase();
    result = result.filter(order =>
      order.order_id.toString().includes(query) ||
      order.shipper.toLowerCase().includes(query) ||
      order.consignee.toLowerCase().includes(query)
    );
  }
  
  if (orderStatusFilter.value) {
    result = result.filter(order =>
      order.transport_status === orderStatusFilter.value
    );
  }
  
  return result;
});

async function loadCargos() {
  try {
    const response = await cargosAPI.getAll();
    cargos.value = response.data;
  } catch (error) {
    console.error('加载货物数据失败:', error);
    ElMessage.error('加载货物数据失败');
  }
}

async function loadOrders() {
  try {
    const response = await cargosAPI.getAllOrders();
    orders.value = response.data;
  } catch (error) {
    console.error('加载订单数据失败:', error);
    ElMessage.error('加载订单数据失败');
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

function handleAddCargo() {
  cargoDialogTitle.value = '新增货物';
  editingCargoId.value = null;
  cargoForm.value = { cargo_name: '', cargo_type: '', cargo_weight: 0, cargo_volume: 0 };
  cargoDialogVisible.value = true;
}

function handleEditCargo(cargo: Cargo) {
  cargoDialogTitle.value = '编辑货物';
  editingCargoId.value = cargo.cargo_id;
  cargoForm.value = {
    cargo_name: cargo.cargo_name,
    cargo_type: cargo.cargo_type,
    cargo_weight: cargo.cargo_weight || 0,
    cargo_volume: cargo.cargo_volume || 0
  };
  cargoDialogVisible.value = true;
}

async function handleDeleteCargo(cargo: Cargo) {
  try {
    await ElMessageBox.confirm(`确定要删除货物 "${cargo.cargo_name}" 吗？`, '提示', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning'
    });

    await cargosAPI.delete(cargo.cargo_id);
    ElMessage.success('删除成功');
    loadCargos();
  } catch (error: any) {
    if (error !== 'cancel') {
      console.error('删除货物失败:', error);
      ElMessage.error('删除失败');
    }
  }
}

async function handleSubmitCargo() {
  try {
    if (editingCargoId.value) {
      await cargosAPI.update(editingCargoId.value, cargoForm.value);
      ElMessage.success('更新成功');
    } else {
      await cargosAPI.create(cargoForm.value);
      ElMessage.success('添加成功');
    }
    cargoDialogVisible.value = false;
    loadCargos();
  } catch (error: any) {
    console.error('操作货物失败:', error);
    ElMessage.error('操作失败');
  }
}

function handleAddOrder() {
  orderDialogTitle.value = '新增订单';
  editingOrderId.value = null;
  orderForm.value = {
    ship_id: null,
    cargo_ids: [],
    shipper: '',
    consignee: '',
    freight_amount: 0,
    transport_status: '待发运',
    tracking_info: ''
  };
  orderDialogVisible.value = true;
}

function handleEditOrder(order: TransportOrder) {
  orderDialogTitle.value = '编辑订单';
  editingOrderId.value = order.order_id;
  orderForm.value = {
    ship_id: order.ship_id,
    cargo_ids: [],
    shipper: order.shipper,
    consignee: order.consignee,
    freight_amount: order.freight_amount || 0,
    transport_status: order.transport_status,
    tracking_info: order.tracking_info || ''
  };
  // 载入当前订单的货物关联用于编辑
  cargosAPI.getOrderDetail(order.order_id).then(res => {
    const cargoList = res.data.cargos || [];
    orderForm.value.cargo_ids = cargoList.map((c: any) => c.cargo_id);
  }).catch(() => {});
  orderDialogVisible.value = true;
}

async function handleViewOrder(order: TransportOrder) {
  try {
    const response = await cargosAPI.getOrderDetail(order.order_id);
    currentOrder.value = response.data.order;
    orderCargos.value = response.data.cargos;
    orderDetailVisible.value = true;
  } catch (error) {
    console.error('加载订单详情失败:', error);
    ElMessage.error('加载订单详情失败');
  }
}

async function handleDeleteOrder(order: TransportOrder) {
  try {
    await ElMessageBox.confirm('确定要删除此订单吗？', '提示', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning'
    });

    await cargosAPI.deleteOrder(order.order_id);
    ElMessage.success('删除成功');
    loadOrders();
  } catch (error: any) {
    if (error !== 'cancel') {
      console.error('删除订单失败:', error);
      ElMessage.error('删除失败');
    }
  }
}

async function handleSubmitOrder() {
  try {
    if (!orderForm.value.ship_id) {
      ElMessage.warning('请选择承运船舶');
      return;
    }

    if (!editingOrderId.value && orderForm.value.cargo_ids.length === 0) {
      ElMessage.warning('请至少选择一个货物');
      return;
    }

    const data: any = { ...orderForm.value };
    if (editingOrderId.value) {
      // 保持原订单创建时间不变
      delete data.order_date;
    } else {
      data.order_date = new Date().toISOString();
    }

    if (editingOrderId.value) {
      await cargosAPI.updateOrder(editingOrderId.value, data);
      ElMessage.success('更新成功');
    } else {
      await cargosAPI.createOrder(data);
      ElMessage.success('添加成功');
    }
    orderDialogVisible.value = false;
    loadOrders();
  } catch (error: any) {
    console.error('操作订单失败:', error);
    ElMessage.error(error.response?.data?.message || '操作失败');
  }
}

function getOrderStatusType(status: string) {
  const map: Record<string, any> = {
    '待发运': 'info',
    '运输中': 'warning',
    '已送达': 'success'
  };
  return map[status] || '';
}

onMounted(() => {
  loadCargos();
  loadOrders();
  loadShips();
});
</script>

<style scoped>
.cargos-page {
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
  align-items: center;
  margin-bottom: 16px;
}
</style>
