<template>
  <div class="routes-page">
    <div class="page-header">
      <h2>航线管理</h2>
      <el-button v-if="authStore.isAdmin()" type="primary" @click="handleAddRoute">
        <el-icon><Plus /></el-icon>
        新增航线
      </el-button>
    </div>

    <el-tabs v-model="activeTab">
      <el-tab-pane label="航线列表" name="routes">
        <div class="search-bar">
          <el-input
            v-model="routeSearchQuery"
            placeholder="搜索港口名称或航线说明"
            clearable
            style="width: 300px"
          >
            <template #prefix>
              <el-icon><Search /></el-icon>
            </template>
          </el-input>
        </div>

        <el-table :data="filteredRoutes" border style="width: 100%">
          <el-table-column prop="route_id" label="航线ID" width="100" />
          <el-table-column label="起点港口" width="200">
            <template #default="{ row }">
              {{ getPortName(row.start_port_id) }}
            </template>
          </el-table-column>
          <el-table-column label="终点港口" width="200">
            <template #default="{ row }">
              {{ getPortName(row.end_port_id) }}
            </template>
          </el-table-column>
          <el-table-column prop="route_description" label="航线说明" />
          <el-table-column label="操作" width="200" v-if="authStore.isAdmin()">
            <template #default="{ row }">
              <el-button size="small" type="primary" @click="handleEditRoute(row)">更新</el-button>
              <el-button size="small" type="danger" @click="handleDeleteRoute(row)">删除</el-button>
            </template>
          </el-table-column>
        </el-table>
      </el-tab-pane>

      <el-tab-pane label="航行计划" name="voyages">
        <div class="search-bar">
          <el-input
            v-model="voyageSearchQuery"
            placeholder="搜索船舶名称"
            clearable
            style="width: 300px"
          >
            <template #prefix>
              <el-icon><Search /></el-icon>
            </template>
          </el-input>
          
          <el-button v-if="authStore.isAdmin()" type="primary" @click="handleAddVoyage" style="margin-left: 10px">
            <el-icon><Plus /></el-icon>
            新增航行计划
          </el-button>
        </div>

        <el-table :data="filteredVoyages" style="width: 100%" border>
          <el-table-column prop="voyage_plan_id" label="计划ID" width="100" />
          <el-table-column label="船舶" width="150">
            <template #default="{ row }">
              {{ getShipName(row.ship_id) }}
            </template>
          </el-table-column>
          <el-table-column label="航线" width="200">
            <template #default="{ row }">
              {{ getRouteName(row.route_id) }}
            </template>
          </el-table-column>
          <el-table-column label="计划出发时间" width="180">
            <template #default="{ row }">
              {{ formatDateTime(row.planned_departure) }}
            </template>
          </el-table-column>
          <el-table-column label="计划到达时间" width="180">
            <template #default="{ row }">
              {{ formatDateTime(row.planned_arrival) }}
            </template>
          </el-table-column>
          <el-table-column label="实际到达时间" width="180">
            <template #default="{ row }">
              <span v-if="row.actual_arrival">{{ formatDateTime(row.actual_arrival) }}</span>
              <el-tag v-else type="warning" size="small">未到达</el-tag>
            </template>
          </el-table-column>
          <el-table-column label="操作" min-width="150" v-if="authStore.isAdmin()">
            <template #default="{ row }">
              <el-button size="small" type="primary" @click="handleEditVoyage(row)">更新</el-button>
              <el-button size="small" type="danger" @click="handleDeleteVoyage(row)">删除</el-button>
            </template>
          </el-table-column>
        </el-table>
      </el-tab-pane>

      <el-tab-pane label="调度管理" name="dispatch">
        <div class="search-bar">
          <el-input
            v-model="dispatchSearchQuery"
            placeholder="搜索船舶名称或调度说明"
            clearable
            style="width: 300px"
          >
            <template #prefix>
              <el-icon><Search /></el-icon>
            </template>
          </el-input>
          
          <el-button v-if="authStore.isAdmin()" type="primary" @click="handleAddDispatch" style="margin-left: 10px">
            <el-icon><Plus /></el-icon>
            新增调度指令
          </el-button>
        </div>

        <el-table :data="filteredDispatches" border style="width: 100%">
          <el-table-column prop="dispatch_id" label="调度ID" width="100" />
          <el-table-column label="船舶" width="150">
            <template #default="{ row }">
              {{ getShipName(row.ship_id) }}
            </template>
          </el-table-column>
          <el-table-column label="调度时间" width="180">
            <template #default="{ row }">
              {{ formatDateTime(row.dispatch_time) }}
            </template>
          </el-table-column>
          <el-table-column prop="dispatch_description" label="调度说明" />
          <el-table-column label="操作" width="220" v-if="authStore.isAdmin()">
            <template #default="{ row }">
              <el-button size="small" type="primary" @click="handleEditDispatch(row)" style="margin-right:8px">编辑</el-button>
              <el-button size="small" type="danger" @click="handleDeleteDispatch(row)">删除</el-button>
            </template>
          </el-table-column>
        </el-table>
      </el-tab-pane>
    </el-tabs>

    <el-dialog v-model="routeDialogVisible" :title="routeDialogTitle" width="600px">
      <el-form :model="routeForm" ref="routeFormRef" label-width="120px">
        <el-form-item label="起点港口" required>
          <el-select v-model="routeForm.start_port_id" filterable style="width: 100%">
            <el-option
              v-for="port in ports"
              :key="port.port_id"
              :label="`${port.port_name_cn} (${port.port_code || ''})`"
              :value="port.port_id"
            />
          </el-select>
        </el-form-item>
        <el-form-item label="终点港口" required>
          <el-select v-model="routeForm.end_port_id" filterable style="width: 100%">
            <el-option
              v-for="port in ports"
              :key="port.port_id"
              :label="`${port.port_name_cn} (${port.port_code || ''})`"
              :value="port.port_id"
            />
          </el-select>
        </el-form-item>
        <el-form-item label="航线说明" required>
          <el-input v-model="routeForm.route_description" type="textarea" :rows="3" />
        </el-form-item>
      </el-form>

      <template #footer>
        <el-button @click="routeDialogVisible = false">取消</el-button>
        <el-button type="primary" @click="handleSubmitRoute">确定</el-button>
      </template>
    </el-dialog>

    <el-dialog v-model="voyageDialogVisible" :title="voyageDialogTitle" width="600px">
      <el-form :model="voyageForm" ref="voyageFormRef" label-width="120px">
        <el-form-item label="船舶" required>
          <el-select v-model="voyageForm.ship_id" style="width: 100%">
            <el-option
              v-for="ship in ships"
              :key="ship.ship_id"
              :label="ship.ship_name"
              :value="ship.ship_id"
            />
          </el-select>
        </el-form-item>
        <el-form-item label="航线" required>
          <el-select v-model="voyageForm.route_id" style="width: 100%">
            <el-option
              v-for="route in routes"
              :key="route.route_id"
              :label="getRouteName(route.route_id)"
              :value="route.route_id"
            />
          </el-select>
        </el-form-item>
        <el-form-item label="计划出发时间" required>
          <el-date-picker
            v-model="voyageForm.planned_departure"
            type="datetime"
            placeholder="选择日期时间"
            style="width: 100%"
          />
        </el-form-item>
        <el-form-item label="计划到达时间" required>
          <el-date-picker
            v-model="voyageForm.planned_arrival"
            type="datetime"
            placeholder="选择日期时间"
            style="width: 100%"
          />
        </el-form-item>
        <el-form-item label="实际到达时间">
          <el-date-picker
            v-model="voyageForm.actual_arrival"
            type="datetime"
            placeholder="选择日期时间（可选）"
            style="width: 100%"
            clearable
          />
        </el-form-item>
      </el-form>

      <template #footer>
        <el-button @click="voyageDialogVisible = false">取消</el-button>
        <el-button type="primary" @click="handleSubmitVoyage">确定</el-button>
      </template>
    </el-dialog>

    <el-dialog v-model="dispatchDialogVisible" :title="dispatchDialogTitle" width="600px">
      <el-form :model="dispatchForm" ref="dispatchFormRef" label-width="120px">
        <el-form-item label="船舶" required>
          <el-select v-model="dispatchForm.ship_id" style="width: 100%">
            <el-option
              v-for="ship in ships"
              :key="ship.ship_id"
              :label="ship.ship_name"
              :value="ship.ship_id"
            />
          </el-select>
        </el-form-item>
        <el-form-item label="调度时间" required>
          <el-date-picker
            v-model="dispatchForm.dispatch_time"
            type="datetime"
            placeholder="选择日期时间"
            style="width: 100%"
          />
        </el-form-item>
        <el-form-item label="调度说明">
          <el-input v-model="dispatchForm.dispatch_description" type="textarea" :rows="3" />
        </el-form-item>
      </el-form>

      <template #footer>
        <el-button @click="dispatchDialogVisible = false">取消</el-button>
        <el-button type="primary" @click="handleSubmitDispatch">确定</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, computed } from 'vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import { Plus, Search } from '@element-plus/icons-vue';
import { routesAPI, shipsAPI } from '../utils/api';
import { useAuthStore } from '../stores/auth';
import { formatDateTime } from '../utils/format';
import type { Route, VoyagePlan, DispatchOrder, Ship, Port } from '../types/database';

const authStore = useAuthStore();
const activeTab = ref('routes');

const routes = ref<Route[]>([]);
const voyages = ref<VoyagePlan[]>([]);
const dispatches = ref<DispatchOrder[]>([]);
const ships = ref<Ship[]>([]);
const ports = ref<Port[]>([]);

// 搜索查询
const routeSearchQuery = ref('');
const voyageSearchQuery = ref('');
const dispatchSearchQuery = ref('');

// 计算属性：过滤航线
const filteredRoutes = computed(() => {
  if (!routeSearchQuery.value) return routes.value;
  const query = routeSearchQuery.value.toLowerCase();
  return routes.value.filter(route => {
    const startPort = getPortName(route.start_port_id).toLowerCase();
    const endPort = getPortName(route.end_port_id).toLowerCase();
    const description = (route.route_description || '').toLowerCase();
    return startPort.includes(query) || endPort.includes(query) || description.includes(query);
  });
});

// 计算属性：过滤航行计划
const filteredVoyages = computed(() => {
  if (!voyageSearchQuery.value) return voyages.value;
  const query = voyageSearchQuery.value.toLowerCase();
  return voyages.value.filter(voyage => {
    const shipName = getShipName(voyage.ship_id).toLowerCase();
    return shipName.includes(query);
  });
});

// 计算属性：过滤调度指令
const filteredDispatches = computed(() => {
  if (!dispatchSearchQuery.value) return dispatches.value;
  const query = dispatchSearchQuery.value.toLowerCase();
  return dispatches.value.filter(dispatch => {
    const shipName = getShipName(dispatch.ship_id).toLowerCase();
    const description = (dispatch.dispatch_description || '').toLowerCase();
    return shipName.includes(query) || description.includes(query);
  });
});

const routeDialogVisible = ref(false);
const routeDialogTitle = ref('');
const routeForm = ref({ start_port_id: null as any, end_port_id: null as any, route_description: '' });
const editingRouteId = ref<number | null>(null);

const voyageDialogVisible = ref(false);
const voyageDialogTitle = ref('');
const editingVoyageId = ref<number | null>(null);
const voyageForm = ref({
  ship_id: null as any,
  route_id: null as any,
  planned_departure: new Date(),
  planned_arrival: new Date(),
  actual_arrival: null as any
});

const dispatchDialogVisible = ref(false);
const dispatchDialogTitle = ref('新增调度指令');
const editingDispatchId = ref<number | null>(null);
const dispatchForm = ref({
  ship_id: null as any,
  dispatch_time: new Date(),
  dispatch_description: ''
});

async function loadRoutes() {
  try {
    const response = await routesAPI.getAll();
    routes.value = response.data;
  } catch (error) {
    console.error('加载航线数据失败:', error);
    ElMessage.error('加载航线数据失败');
  }
}

async function loadVoyages() {
  try {
    const response = await routesAPI.getAllVoyages();
    voyages.value = response.data;
  } catch (error) {
    console.error('加载航行计划失败:', error);
    ElMessage.error('加载航行计划失败');
  }
}

async function loadDispatches() {
  try {
    const response = await routesAPI.getAllDispatches();
    dispatches.value = response.data;
  } catch (error) {
    console.error('加载调度指令失败:', error);
    ElMessage.error('加载调度指令失败');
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

async function loadPorts() {
  try {
    const response = await routesAPI.getAllPorts();
    ports.value = response.data;
  } catch (error) {
    console.error('加载港口列表失败:', error);
  }
}

function getPortName(portId: number) {
  const port = ports.value.find(p => p.port_id === portId);
  return port ? `${port.port_name_cn} (${port.port_code || ''})` : '-';
}

function getShipName(shipId: number) {
  const ship = ships.value.find(s => s.ship_id === shipId);
  return ship ? ship.ship_name : '-';
}

function getRouteName(routeId: number) {
  const route = routes.value.find(r => r.route_id === routeId);
  if (!route) return '-';
  return `${getPortName(route.start_port_id)} → ${getPortName(route.end_port_id)}`;
}

function handleAddRoute() {
  routeDialogTitle.value = '新增航线';
  editingRouteId.value = null;
  routeForm.value = { start_port_id: null, end_port_id: null, route_description: '' };
  routeDialogVisible.value = true;
}

function handleEditRoute(route: Route) {
  routeDialogTitle.value = '编辑航线';
  editingRouteId.value = route.route_id;
  routeForm.value = { ...route };
  routeDialogVisible.value = true;
}

async function handleDeleteRoute(route: Route) {
  try {
    await ElMessageBox.confirm('确定要删除此航线吗？', '提示', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning'
    });

    await routesAPI.delete(route.route_id);
    ElMessage.success('删除成功');
    loadRoutes();
  } catch (error: any) {
    if (error !== 'cancel') {
      ElMessage.error('删除失败');
    }
  }
}

async function handleSubmitRoute() {
  try {
    if (editingRouteId.value) {
      await routesAPI.update(editingRouteId.value, routeForm.value);
      ElMessage.success('更新成功');
    } else {
      await routesAPI.create(routeForm.value);
      ElMessage.success('添加成功');
    }

    routeDialogVisible.value = false;
    loadRoutes();
  } catch (error: any) {
    ElMessage.error('操作失败');
  }
}

function handleAddVoyage() {
  voyageDialogTitle.value = '新增航行计划';
  editingVoyageId.value = null;
  voyageForm.value = {
    ship_id: null,
    route_id: null,
    planned_departure: new Date(),
    planned_arrival: new Date(),
    actual_arrival: null
  };
  voyageDialogVisible.value = true;
}

function handleEditVoyage(voyage: VoyagePlan) {
  voyageDialogTitle.value = '编辑航行计划';
  editingVoyageId.value = voyage.voyage_plan_id;
  voyageForm.value = {
    ship_id: voyage.ship_id,
    route_id: voyage.route_id,
    planned_departure: new Date(voyage.planned_departure),
    planned_arrival: new Date(voyage.planned_arrival),
    actual_arrival: voyage.actual_arrival ? new Date(voyage.actual_arrival) : null
  };
  voyageDialogVisible.value = true;
}

async function handleSubmitVoyage() {
  try {
    const data: any = {
      ship_id: voyageForm.value.ship_id,
      route_id: voyageForm.value.route_id,
      planned_departure: new Date(voyageForm.value.planned_departure).toISOString(),
      planned_arrival: new Date(voyageForm.value.planned_arrival).toISOString()
    };

    // 如果有实际到达时间，添加到数据中
    if (voyageForm.value.actual_arrival) {
      data.actual_arrival = new Date(voyageForm.value.actual_arrival).toISOString();
    }

    if (editingVoyageId.value) {
      await routesAPI.updateVoyage(editingVoyageId.value, data);
      ElMessage.success('更新成功');
    } else {
      await routesAPI.createVoyage(data);
      ElMessage.success('添加成功');
    }

    voyageDialogVisible.value = false;
    loadVoyages();
  } catch (error: any) {
    ElMessage.error('操作失败');
  }
}

async function handleDeleteVoyage(voyage: VoyagePlan) {
  try {
    await ElMessageBox.confirm('确定要删除此航行计划吗？', '提示', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning'
    });

    await routesAPI.deleteVoyage(voyage.voyage_plan_id);
    ElMessage.success('删除成功');
    loadVoyages();
  } catch (error: any) {
    if (error !== 'cancel') {
      ElMessage.error('删除失败');
    }
  }
}

function handleAddDispatch() {
  dispatchForm.value = {
    ship_id: null,
    dispatch_time: new Date(),
    dispatch_description: ''
  };
  editingDispatchId.value = null;
  dispatchDialogTitle.value = '新增调度指令';
  dispatchDialogVisible.value = true;
}

async function handleSubmitDispatch() {
  try {
    const data = {
      ...dispatchForm.value,
      dispatch_time: new Date(dispatchForm.value.dispatch_time).toISOString()
    };

    if (editingDispatchId.value) {
      await routesAPI.updateDispatch(editingDispatchId.value, data);
      ElMessage.success('更新成功');
    } else {
      await routesAPI.createDispatch(data);
      ElMessage.success('添加成功');
    }
    dispatchDialogVisible.value = false;
    loadDispatches();
  } catch (error: any) {
    ElMessage.error('操作失败');
  }
}

function handleEditDispatch(row: DispatchOrder) {
  dispatchForm.value = {
    ship_id: row.ship_id,
    dispatch_time: new Date(row.dispatch_time),
    dispatch_description: row.dispatch_description || ''
  } as any;
  editingDispatchId.value = row.dispatch_id;
  dispatchDialogTitle.value = '编辑调度指令';
  dispatchDialogVisible.value = true;
}

async function handleDeleteDispatch(dispatch: DispatchOrder) {
  try {
    await ElMessageBox.confirm('确定要删除此调度指令吗？', '提示', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning'
    });

    await routesAPI.deleteDispatch(dispatch.dispatch_id);
    ElMessage.success('删除成功');
    loadDispatches();
  } catch (error: any) {
    if (error !== 'cancel') {
      ElMessage.error('删除失败');
    }
  }
}

onMounted(() => {
  loadRoutes();
  loadVoyages();
  loadDispatches();
  loadShips();
  loadPorts();
});
</script>

<style scoped>
.routes-page {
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
  margin-bottom: 16px;
}
</style>
