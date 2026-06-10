<template>
  <div class="reports-page">
    <div class="page-header">
      <h2>统计分析</h2>
    </div>

    <el-row :gutter="24" class="stats-section">
      <el-col :xs="24" :sm="12" :lg="6">
        <div class="stat-card">
          <div class="stat-title">总船舶数</div>
          <div class="stat-value">{{ stats.totalShips }}</div>
        </div>
      </el-col>

      <el-col :xs="24" :sm="12" :lg="6">
        <div class="stat-card">
          <div class="stat-title">总运输订单</div>
          <div class="stat-value">{{ stats.totalOrders }}</div>
        </div>
      </el-col>

      <el-col :xs="24" :sm="12" :lg="6">
        <div class="stat-card">
          <div class="stat-title">总船员数</div>
          <div class="stat-value">{{ stats.totalCrews }}</div>
        </div>
      </el-col>

      <el-col :xs="24" :sm="12" :lg="6">
        <div class="stat-card">
          <div class="stat-title">总航线数</div>
          <div class="stat-value">{{ stats.totalRoutes }}</div>
        </div>
      </el-col>
    </el-row>

    <el-row :gutter="24" class="stats-section">
      <el-col :xs="24" :sm="12" :lg="6">
        <div class="stat-card">
          <div class="stat-title">进行中订单</div>
          <div class="stat-value">{{ stats.activeOrders }}</div>
        </div>
      </el-col>

      <el-col :xs="24" :sm="12" :lg="6">
        <div class="stat-card">
          <div class="stat-title">未到港航行计划</div>
          <div class="stat-value">{{ stats.activeVoyages }}</div>
        </div>
      </el-col>
    </el-row>

    <el-row :gutter="24" class="charts-section">
      <el-col :xs="24" :lg="12">
        <div class="chart-card">
          <div class="chart-title">船舶状态分布</div>
          <div ref="shipStatusChart" class="chart-container"></div>
        </div>
      </el-col>

      <el-col :xs="24" :lg="12">
        <div class="chart-card">
          <div class="chart-title">订单状态分布</div>
          <div ref="orderStatusChart" class="chart-container"></div>
        </div>
      </el-col>
    </el-row>

    <el-row :gutter="24" class="charts-section">
      <el-col :span="24">
        <div class="chart-card">
          <div class="chart-title">船员职位分布</div>
          <div ref="crewPositionChart" class="chart-container" style="height: 350px"></div>
        </div>
      </el-col>
    </el-row>

    <el-row :gutter="24" class="charts-section">
      <el-col :span="24">
        <div class="chart-card">
          <div class="chart-title-with-control">
            <div class="chart-title">月度订单趋势</div>
            <el-select v-model="selectedTrendYear" placeholder="选择年份" @change="handleTrendYearChange" style="width: 120px">
              <el-option
                v-for="year in availableYears"
                :key="year"
                :label="`${year}年`"
                :value="year"
              />
            </el-select>
          </div>
          <div ref="orderTrendChart" class="chart-container" style="height: 350px"></div>
        </div>
      </el-col>
    </el-row>

    <el-row :gutter="24" class="charts-section">
      <el-col :span="24">
        <div class="chart-card">
          <div class="chart-title">港口运输量统计</div>
          <div ref="portStatChart" class="chart-container" style="height: 350px"></div>
        </div>
      </el-col>
    </el-row>

    <el-row :gutter="24" class="charts-section">
      <el-col :xs="24" :lg="12">
        <div class="chart-card">
          <div class="chart-title-with-control">
            <div class="chart-title">月度运营指标（订单数/运费万元）</div>
            <el-select v-model="selectedOpYear" placeholder="选择年份" @change="handleOpYearChange" style="width: 120px">
              <el-option
                v-for="year in availableYears"
                :key="year"
                :label="`${year}年`"
                :value="year"
              />
            </el-select>
          </div>
          <div ref="monthlyOpChart" class="chart-container" style="height: 350px"></div>
        </div>
      </el-col>

      <el-col :xs="24" :lg="12">
        <div class="chart-card">
          <div class="chart-title">证书到期预警（30天内）</div>
          <div ref="expiringCertChart" class="chart-container" style="height: 350px"></div>
          <el-divider content-position="left">到期证书明细</el-divider>
          <el-row :gutter="24">
            <el-col :xs="24" :lg="12">
              <div class="chart-card">
                <div class="chart-title">船舶证书</div>
                <el-table :data="shipCertDetail" border>
                  <el-table-column prop="ship_name" label="船舶" width="150" />
                  <el-table-column prop="certificate_type" label="证书类型" />
                  <el-table-column label="失效日期" width="120">
                    <template #default="{ row }">{{ formatDate(row.expiry_date) }}</template>
                  </el-table-column>
                </el-table>
              </div>
            </el-col>
            <el-col :xs="24" :lg="12">
              <div class="chart-card">
                <div class="chart-title">船员证书</div>
                <el-table :data="crewCertDetail" border>
                  <el-table-column prop="crew_name" label="船员" width="120" />
                  <el-table-column prop="certificate_info" label="证书信息" />
                  <el-table-column label="有效期" width="120">
                    <template #default="{ row }">{{ formatDate(row.certificate_expiry) }}</template>
                  </el-table-column>
                </el-table>
              </div>
            </el-col>
          </el-row>
        </div>
      </el-col>
    </el-row>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, nextTick } from 'vue';
import { formatDate } from '../utils/format';
import { reportsAPI } from '../utils/api';
import * as echarts from 'echarts';

const stats = ref({
  totalShips: 0,
  totalOrders: 0,
  totalCrews: 0,
  totalRoutes: 0
});

const shipStatusChart = ref<HTMLElement>();
const orderStatusChart = ref<HTMLElement>();
const orderTrendChart = ref<HTMLElement>();
const portStatChart = ref<HTMLElement>();
const monthlyOpChart = ref<HTMLElement>();
const expiringCertChart = ref<HTMLElement>();
const crewPositionChart = ref<HTMLElement>();
const availableYears = ref<number[]>([]);
const selectedTrendYear = ref<number>(new Date().getFullYear());
const selectedOpYear = ref<number>(new Date().getFullYear());
const shipCertDetail = ref<any[]>([]);
const crewCertDetail = ref<any[]>([]);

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
      selectedTrendYear.value = availableYears.value[0];
    }
  } catch (error) {
    console.error('加载可用年份失败:', error);
  }
}

async function initShipStatusChart() {
  if (!shipStatusChart.value) return;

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

    const chart = echarts.init(shipStatusChart.value);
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
            show: true,
            formatter: '{b}: {c}艘 ({d}%)'
          },
          data: [
            { value: statusCount['在航'], name: '在航', itemStyle: { color: '#67C23A' } },
            { value: statusCount['在港'], name: '在港', itemStyle: { color: '#409EFF' } },
            { value: statusCount['维修'], name: '维修', itemStyle: { color: '#F56C6C' } }
          ]
        }
      ]
    });

    window.addEventListener('resize', () => chart.resize());
  } catch (error) {
    console.error('加载船舶状态分布失败:', error);
  }
}

async function initOrderStatusChart() {
  if (!orderStatusChart.value) return;

  try {
    const response = await reportsAPI.getOrderStatus();
    const statusData = response.data;

    // 将后端返回的状态数据转换为图表格式
    const statusCount: Record<string, number> = { '待发运': 0, '运输中': 0, '已送达': 0 };
    statusData.forEach((item: any) => {
      if (item.transport_status && statusCount.hasOwnProperty(item.transport_status)) {
        statusCount[item.transport_status] = item.count;
      }
    });

    const chart = echarts.init(orderStatusChart.value);
    chart.setOption({
      tooltip: {
        trigger: 'item',
        formatter: '{b}: {c}单 ({d}%)'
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
            show: true,
            formatter: '{b}: {c}单 ({d}%)'
          },
          data: [
            { value: statusCount['待发运'], name: '待发运', itemStyle: { color: '#909399' } },
            { value: statusCount['运输中'], name: '运输中', itemStyle: { color: '#E6A23C' } },
            { value: statusCount['已送达'], name: '已送达', itemStyle: { color: '#67C23A' } }
          ]
        }
      ]
    });

    window.addEventListener('resize', () => chart.resize());
  } catch (error) {
    console.error('加载订单状态分布失败:', error);
  }
}

async function initOrderTrendChart(year?: number) {
  if (!orderTrendChart.value) return;

  try {
    const response = await reportsAPI.getOrderTrend(year || selectedTrendYear.value);
    const monthData = response.data;

    const chart = echarts.init(orderTrendChart.value);
    chart.setOption({
      tooltip: {
        trigger: 'axis',
        axisPointer: {
          type: 'cross'
        }
      },
      grid: {
        left: '3%',
        right: '4%',
        bottom: '3%',
        containLabel: true
      },
      xAxis: {
        type: 'category',
        boundaryGap: false,
        data: ['1月', '2月', '3月', '4月', '5月', '6月', '7月', '8月', '9月', '10月', '11月', '12月']
      },
      yAxis: {
        type: 'value'
      },
      series: [
        {
          name: '订单数',
          type: 'line',
          smooth: true,
          data: monthData,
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
    console.error('加载月度订单趋势失败:', error);
  }
}

async function handleTrendYearChange() {
  await initOrderTrendChart(selectedTrendYear.value);
}

async function initMonthlyOpChart(year?: number) {
  if (!monthlyOpChart.value) return;
  try {
    const response = await reportsAPI.getMonthlyOperation(year || selectedOpYear.value);
    const data = response.data;

    const chart = echarts.init(monthlyOpChart.value);
    chart.setOption({
      tooltip: { trigger: 'axis' },
      grid: { left: '3%', right: '4%', bottom: '3%', containLabel: true },
      xAxis: { type: 'category', data: ['1月','2月','3月','4月','5月','6月','7月','8月','9月','10月','11月','12月'] },
      yAxis: [
        { type: 'value', name: '订单数' },
        { type: 'value', name: '运费(万元)' }
      ],
      series: [
        { name: '订单数', type: 'bar', data: data.orders, itemStyle: { color: '#67C23A' } },
        { name: '运费(万元)', type: 'line', yAxisIndex: 1, smooth: true, data: data.amount, itemStyle: { color: '#E6A23C' } }
      ]
    });
    window.addEventListener('resize', () => chart.resize());
  } catch (error) {
    console.error('加载月度运营指标失败:', error);
  }
}

async function handleOpYearChange() {
  await initMonthlyOpChart(selectedOpYear.value);
}

async function initExpiringCertChart() {
  if (!expiringCertChart.value) return;
  try {
    const response = await reportsAPI.getExpiringCertificates();
    const shipCerts: any[] = response.data.shipCertificates || [];
    const crewCerts: any[] = response.data.crewCertificates || [];
    shipCertDetail.value = shipCerts;
    crewCertDetail.value = crewCerts;

    const shipTypeCount: Record<string, number> = {};
    shipCerts.forEach(c => { shipTypeCount[c.certificate_type] = (shipTypeCount[c.certificate_type] || 0) + 1; });
    const crewTypeCount: Record<string, number> = {};
    crewCerts.forEach(c => { const t = c.certificate_info || '证书'; crewTypeCount[t] = (crewTypeCount[t] || 0) + 1; });

    const shipData = Object.keys(shipTypeCount).map(k => ({ name: k || '未知', value: shipTypeCount[k] }));
    const crewData = Object.keys(crewTypeCount).map(k => ({ name: k || '未知', value: crewTypeCount[k] }));

    const chart = echarts.init(expiringCertChart.value);
    chart.setOption({
      tooltip: { trigger: 'item' },
      legend: { bottom: 0 },
      series: [
        {
          name: '船舶证书', type: 'pie', radius: '40%', center: ['25%', '50%'],
          data: shipData
        },
        {
          name: '船员证书', type: 'pie', radius: '40%', center: ['75%', '50%'],
          data: crewData
        }
      ]
    });
    window.addEventListener('resize', () => chart.resize());
  } catch (error) {
    console.error('加载证书到期预警失败:', error);
  }
}

async function initCrewPositionChart() {
  if (!crewPositionChart.value) return;
  try {
    const response = await reportsAPI.getCrewPosition();
    const data = response.data || [];
    const chart = echarts.init(crewPositionChart.value);
    chart.setOption({
      tooltip: { trigger: 'item' },
      legend: { bottom: 0 },
      series: [
        {
          type: 'pie', radius: ['40%', '70%'],
          data: data.map((d: any) => ({ name: d.crew_position || '未知', value: d.count }))
        }
      ]
    });
    window.addEventListener('resize', () => chart.resize());
  } catch (error) {
    console.error('加载船员职位分布失败:', error);
  }
}

async function initPortStatChart() {
  if (!portStatChart.value) return;

  try {
    const response = await reportsAPI.getPortVolume();
    const ports = response.data;

    const chart = echarts.init(portStatChart.value);
    chart.setOption({
      tooltip: {
        trigger: 'axis',
        axisPointer: {
          type: 'shadow'
        },
        formatter: (params: any) => {
          const data = params[0];
          const port = ports.find((p: any) => p.port_name_cn === data.name);
          return `${data.name}<br/>运费总额: ¥${data.value.toLocaleString()}<br/>订单数: ${port?.order_count || 0}`;
        }
      },
      grid: {
        left: '3%',
        right: '4%',
        bottom: '3%',
        containLabel: true
      },
      xAxis: {
        type: 'category',
        data: ports?.map((p: any) => p.port_name_cn) || [],
        axisLabel: {
          rotate: 30
        }
      },
      yAxis: {
        type: 'value',
        name: '运费总额 (元)'
      },
      series: [
        {
          type: 'bar',
          data: ports?.map((p: any) => p.total_amount) || [],
          itemStyle: {
            color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
              { offset: 0, color: '#83bff6' },
              { offset: 0.5, color: '#188df0' },
              { offset: 1, color: '#188df0' }
            ])
          },
          barWidth: '60%'
        }
      ]
    });

    window.addEventListener('resize', () => chart.resize());
  } catch (error) {
    console.error('加载港口运输量统计失败:', error);
  }
}

onMounted(async () => {
  await loadStats();
  await loadAvailableYears();
  await nextTick();
  await Promise.all([
    initShipStatusChart(),
    initOrderStatusChart(),
    initOrderTrendChart(),
    initPortStatChart(),
    initMonthlyOpChart(),
    initExpiringCertChart(),
    initCrewPositionChart()
  ]);
});
</script>

<style scoped>
.reports-page {
  width: 100%;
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

.stats-section {
  margin-bottom: 24px;
}

.stat-card {
  background: white;
  border-radius: 12px;
  padding: 24px;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.08);
  text-align: center;
  margin-bottom: 20px;
}

.stat-title {
  font-size: 14px;
  color: #909399;
  margin-bottom: 12px;
}

.stat-value {
  font-size: 32px;
  font-weight: 700;
  color: #303133;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
}

.charts-section {
  margin-bottom: 24px;
}

.chart-card {
  background: white;
  border-radius: 12px;
  padding: 24px;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.08);
  margin-bottom: 20px;
}

.chart-title {
  font-size: 18px;
  font-weight: 600;
  color: #303133;
  margin-bottom: 20px;
}

.chart-title-with-control {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 20px;
}

.chart-title-with-control .chart-title {
  margin-bottom: 0;
}

.chart-container {
  width: 100%;
  height: 300px;
}
</style>
