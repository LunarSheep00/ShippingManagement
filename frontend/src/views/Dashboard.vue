<template>
  <div class="dashboard">
    <el-row :gutter="24" class="stats-row">
      <el-col :xs="24" :sm="12" :lg="6">
        <div class="stat-card ship-card">
          <div class="stat-icon">
            <el-icon :size="32"><Ship /></el-icon>
          </div>
          <div class="stat-content">
            <div class="stat-value">{{ stats.totalShips }}</div>
            <div class="stat-label">船舶总数</div>
          </div>
        </div>
      </el-col>

      <el-col :xs="24" :sm="12" :lg="6">
        <div class="stat-card cargo-card">
          <div class="stat-icon">
            <el-icon :size="32"><Box /></el-icon>
          </div>
          <div class="stat-content">
            <div class="stat-value">{{ stats.activeOrders }}</div>
            <div class="stat-label">运输中订单</div>
          </div>
        </div>
      </el-col>

      <el-col :xs="24" :sm="12" :lg="6">
        <div class="stat-card crew-card">
          <div class="stat-icon">
            <el-icon :size="32"><User /></el-icon>
          </div>
          <div class="stat-content">
            <div class="stat-value">{{ stats.totalCrews }}</div>
            <div class="stat-label">船员总数</div>
          </div>
        </div>
      </el-col>

      <el-col :xs="24" :sm="12" :lg="6">
        <div class="stat-card route-card">
          <div class="stat-icon">
            <el-icon :size="32"><Location /></el-icon>
          </div>
          <div class="stat-content">
            <div class="stat-value">{{ stats.activeVoyages }}</div>
            <div class="stat-label">活跃航线</div>
          </div>
        </div>
      </el-col>
    </el-row>

    <el-row :gutter="24" class="charts-row">
      <el-col :xs="24" :lg="12">
        <div class="chart-card">
          <div class="chart-header">
            <h3>船舶状态分布</h3>
          </div>
          <div ref="shipStatusChartRef" class="chart-container"></div>
        </div>
      </el-col>

      <el-col :xs="24" :lg="12">
        <div class="chart-card">
          <div class="chart-header">
            <h3>运输订单趋势</h3>
            <el-select v-model="selectedYear" placeholder="选择年份" @change="handleYearChange" style="width: 120px">
              <el-option
                v-for="year in availableYears"
                :key="year"
                :label="`${year}年`"
                :value="year"
              />
            </el-select>
          </div>
          <div ref="orderTrendChartRef" class="chart-container"></div>
        </div>
      </el-col>
    </el-row>

    <el-row :gutter="24" class="charts-row">
      <el-col :xs="24" :lg="16">
        <div class="chart-card">
          <div class="chart-header">
            <h3>月度运营数据</h3>
            <el-select v-model="selectedOperationYear" placeholder="选择年份" @change="handleOperationYearChange" style="width: 120px">
              <el-option
                v-for="year in availableYears"
                :key="year"
                :label="`${year}年`"
                :value="year"
              />
            </el-select>
          </div>
          <div ref="operationChartRef" class="chart-container"></div>
        </div>
      </el-col>

      <el-col :xs="24" :lg="8">
        <div class="chart-card">
          <div class="chart-header">
            <h3>证书到期提醒</h3>
          </div>
          <div class="reminder-list">
            <div v-for="cert in expiringCertificates" :key="cert.certificate_id" class="reminder-item">
              <div class="reminder-icon">
                <el-icon><Warning /></el-icon>
              </div>
              <div class="reminder-content">
                <div class="reminder-title">{{ cert.certificate_type }}</div>
                <div class="reminder-date">到期日期: {{ formatDate(cert.expiry_date) }}</div>
              </div>
            </div>
            <el-empty v-if="expiringCertificates.length === 0" description="暂无即将到期的证书" :image-size="80" />
          </div>
        </div>
      </el-col>
    </el-row>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, nextTick } from 'vue';
import { reportsAPI } from '../utils/api';
import * as echarts from 'echarts';
import { Ship, Box, User, Location, Warning } from '@element-plus/icons-vue';
import { formatDate } from '../utils/format';

const stats = ref({
  totalShips: 0,
  activeOrders: 0,
  totalCrews: 0,
  activeVoyages: 0
});

const expiringCertificates = ref<any[]>([]);
const availableYears = ref<number[]>([]);
const selectedYear = ref<number>(new Date().getFullYear());
const selectedOperationYear = ref<number>(new Date().getFullYear());

const shipStatusChartRef = ref<HTMLElement>();
const orderTrendChartRef = ref<HTMLElement>();
const operationChartRef = ref<HTMLElement>();

async function loadStats() {
  try {
    const response = await reportsAPI.getStats();
    stats.value = response.data;
  } catch (error) {
    console.error('加载统计数据失败:', error);
  }
}

async function loadAvailableYears() {
  try {
    const response = await reportsAPI.getAvailableYears();
    availableYears.value = response.data;
    if (availableYears.value.length > 0) {
      selectedYear.value = availableYears.value[0];
      selectedOperationYear.value = availableYears.value[0];
    }
  } catch (error) {
    console.error('加载可用年份失败:', error);
  }
}

async function loadExpiringCertificates() {
  try {
    const response = await reportsAPI.getExpiringCertificates();
    const { shipCertificates, crewCertificates } = response.data;
    
    // 合并船舶证书和船员证书
    const allCerts: any[] = [];
    
    // 添加船舶证书
    if (shipCertificates) {
      shipCertificates.forEach((cert: any) => {
        allCerts.push({
          certificate_id: `ship_${cert.certificate_id}`,
          certificate_type: `${cert.ship_name} - ${cert.certificate_type}`,
          expiry_date: cert.expiry_date
        });
      });
    }
    
    // 添加船员证书
    if (crewCertificates) {
      crewCertificates.forEach((cert: any) => {
        allCerts.push({
          certificate_id: `crew_${cert.crew_id}`,
          certificate_type: `${cert.crew_name} - ${cert.certificate_info}`,
          expiry_date: cert.certificate_expiry
        });
      });
    }
    
    // 按到期日期排序
    allCerts.sort((a, b) => new Date(a.expiry_date).getTime() - new Date(b.expiry_date).getTime());
    
    expiringCertificates.value = allCerts;
  } catch (error) {
    console.error('加载即将到期证书失败:', error);
  }
}

async function initShipStatusChart() {
  if (!shipStatusChartRef.value) return;

  try {
    const response = await reportsAPI.getShipStatus();
    const statusData = response.data;

    // 将后端返回的状态数据转换为图表格式
    const statusCount: Record<string, number> = { '在航': 0, '在港': 0, '维修': 0 };
    statusData.forEach((item: any) => {
      if (item.ship_status && statusCount.hasOwnProperty(item.ship_status)) {
        statusCount[item.ship_status] = item.count;
      }
    });

    const chart = echarts.init(shipStatusChartRef.value);
    chart.setOption({
      tooltip: {
        trigger: 'item',
        formatter: '{b}: {c}艘 ({d}%)'
      },
      legend: {
        bottom: '5%',
        left: 'center'
      },
      series: [
        {
          type: 'pie',
          radius: ['40%', '70%'],
          avoidLabelOverlap: false,
          itemStyle: {
            borderRadius: 10,
            borderColor: '#fff',
            borderWidth: 2
          },
          label: {
            show: false,
            position: 'center'
          },
          emphasis: {
            label: {
              show: true,
              fontSize: 20,
              fontWeight: 'bold'
            }
          },
          labelLine: {
            show: false
          },
          data: [
            { value: statusCount['在航'] || 0, name: '在航', itemStyle: { color: '#67C23A' } },
            { value: statusCount['在港'] || 0, name: '在港', itemStyle: { color: '#409EFF' } },
            { value: statusCount['维修'] || 0, name: '维修', itemStyle: { color: '#F56C6C' } }
          ]
        }
      ]
    });

    window.addEventListener('resize', () => chart.resize());
  } catch (error) {
    console.error('初始化船舶状态图表失败:', error);
  }
}

async function initOrderTrendChart(year?: number) {
  if (!orderTrendChartRef.value) return;

  try {
    const response = await reportsAPI.getOrderTrend(year || selectedYear.value);
    const monthData = response.data;

    const chart = echarts.init(orderTrendChartRef.value);
    chart.setOption({
      tooltip: {
        trigger: 'axis',
        formatter: (params: any) => {
          const data = params[0];
          return `${data.name}<br/>订单数: ${data.value}`;
        }
      },
      xAxis: {
        type: 'category',
        data: ['1月', '2月', '3月', '4月', '5月', '6月', '7月', '8月', '9月', '10月', '11月', '12月']
      },
      yAxis: {
        type: 'value'
      },
      series: [
        {
          data: monthData,
          type: 'line',
          smooth: true,
          areaStyle: {
            color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
              { offset: 0, color: 'rgba(64, 158, 255, 0.5)' },
              { offset: 1, color: 'rgba(64, 158, 255, 0.1)' }
            ])
          },
          itemStyle: {
            color: '#409EFF'
          }
        }
      ]
    });

    window.addEventListener('resize', () => chart.resize());
  } catch (error) {
    console.error('初始化订单趋势图表失败:', error);
  }
}

async function handleYearChange() {
  await initOrderTrendChart(selectedYear.value);
}

async function initOperationChart(year?: number) {
  if (!operationChartRef.value) return;

  try {
    const response = await reportsAPI.getMonthlyOperation(year || selectedOperationYear.value);
    const { orders, amount } = response.data;

    const chart = echarts.init(operationChartRef.value);
    chart.setOption({
      tooltip: {
        trigger: 'axis',
        axisPointer: {
          type: 'shadow'
        }
      },
      legend: {
        data: ['订单数量', '运费收入']
      },
      xAxis: {
        type: 'category',
        data: ['1月', '2月', '3月', '4月', '5月', '6月', '7月', '8月', '9月', '10月', '11月', '12月']
      },
      yAxis: [
        {
          type: 'value',
          name: '订单数量(单)',
          position: 'left'
        },
        {
          type: 'value',
          name: '运费收入(万元)',
          position: 'right'
        }
      ],
      series: [
        {
          name: '订单数量',
          type: 'bar',
          data: orders,
          itemStyle: {
            color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
              { offset: 0, color: '#83bff6' },
              { offset: 1, color: '#188df0' }
            ])
          }
        },
        {
          name: '运费收入',
          type: 'line',
          yAxisIndex: 1,
          data: amount,
          itemStyle: {
            color: '#67C23A'
          }
        }
      ]
    });

    window.addEventListener('resize', () => chart.resize());
  } catch (error) {
    console.error('初始化运营数据图表失败:', error);
  }
}

async function handleOperationYearChange() {
  await initOperationChart(selectedOperationYear.value);
}

onMounted(async () => {
  await loadStats();
  await loadAvailableYears();
  await loadExpiringCertificates();
  await nextTick();
  await Promise.all([
    initShipStatusChart(),
    initOrderTrendChart(),
    initOperationChart()
  ]);
});
</script>

<style scoped>
.dashboard {
  width: 100%;
}

.stats-row {
  margin-bottom: 24px;
}

.stat-card {
  background: white;
  border-radius: 12px;
  padding: 24px;
  display: flex;
  align-items: center;
  gap: 20px;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.08);
  transition: all 0.3s;
  cursor: pointer;
  margin-bottom: 20px;
}

.stat-card:hover {
  transform: translateY(-4px);
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.12);
}

.stat-icon {
  width: 64px;
  height: 64px;
  border-radius: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: white;
}

.ship-card .stat-icon {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
}

.cargo-card .stat-icon {
  background: linear-gradient(135deg, #f093fb 0%, #f5576c 100%);
}

.crew-card .stat-icon {
  background: linear-gradient(135deg, #4facfe 0%, #00f2fe 100%);
}

.route-card .stat-icon {
  background: linear-gradient(135deg, #43e97b 0%, #38f9d7 100%);
}

.stat-content {
  flex: 1;
}

.stat-value {
  font-size: 32px;
  font-weight: 700;
  color: #303133;
  line-height: 1;
  margin-bottom: 8px;
}

.stat-label {
  font-size: 14px;
  color: #909399;
}

.charts-row {
  margin-bottom: 24px;
}

.chart-card {
  background: white;
  border-radius: 12px;
  padding: 24px;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.08);
  margin-bottom: 20px;
}

.chart-header {
  margin-bottom: 20px;
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.chart-header h3 {
  font-size: 18px;
  font-weight: 600;
  color: #303133;
  margin: 0;
}

.chart-container {
  width: 100%;
  height: 300px;
}

.reminder-list {
  max-height: 300px;
  overflow-y: auto;
}

.reminder-item {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 16px;
  border-radius: 8px;
  background: #fef0f0;
  margin-bottom: 12px;
  transition: all 0.3s;
}

.reminder-item:hover {
  background: #fde2e2;
  transform: translateX(4px);
}

.reminder-icon {
  width: 40px;
  height: 40px;
  border-radius: 50%;
  background: #f56c6c;
  color: white;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.reminder-content {
  flex: 1;
}

.reminder-title {
  font-size: 14px;
  font-weight: 500;
  color: #303133;
  margin-bottom: 4px;
}

.reminder-date {
  font-size: 12px;
  color: #909399;
}
</style>
