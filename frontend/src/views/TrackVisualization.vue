<template>
  <div class="track-page">
    <!-- ── Left: Filter + Ship List ─────────────────── -->
    <aside class="left-panel">
      <div class="panel-header">
        <span class="panel-title">航线筛选</span>
        <el-button size="small" text @click="handleReset">重置</el-button>
      </div>

      <el-form label-width="70px" size="small" class="filter-form">
        <el-form-item label="船舶名称">
          <el-input v-model="filterParams.ship_name" placeholder="模糊搜索" clearable />
        </el-form-item>
        <el-form-item label="船舶状态">
          <el-select v-model="filterParams.ship_status" placeholder="全部" clearable style="width:100%">
            <el-option label="在航" value="在航" />
            <el-option label="在港" value="在港" />
            <el-option label="维修" value="维修" />
          </el-select>
        </el-form-item>
        <el-form-item label="起点港口">
          <el-select v-model="filterParams.start_port_id" placeholder="全部" clearable filterable style="width:100%">
            <el-option v-for="p in ports" :key="p.port_id" :label="p.port_name_cn" :value="p.port_id" />
          </el-select>
        </el-form-item>
        <el-form-item label="终点港口">
          <el-select v-model="filterParams.end_port_id" placeholder="全部" clearable filterable style="width:100%">
            <el-option v-for="p in ports" :key="p.port_id" :label="p.port_name_cn" :value="p.port_id" />
          </el-select>
        </el-form-item>
        <el-form-item label="时间范围">
          <el-date-picker
            v-model="timeRangeFilter"
            type="datetimerange"
            start-placeholder="出发"
            end-placeholder="到达"
            style="width:100%"
            format="MM/DD HH:mm"
            size="small"
          />
        </el-form-item>
        <el-form-item>
          <el-button type="primary" size="small" style="width:100%" @click="handleFilter" :loading="loading">
            筛选
          </el-button>
        </el-form-item>
      </el-form>

      <el-divider style="margin:8px 0" />

      <div class="ship-list-header">
        <span class="panel-title">船舶列表</span>
        <el-tag size="small">{{ voyages.length }} 条</el-tag>
      </div>

      <div class="ship-list" v-loading="loading">
        <el-empty v-if="!loading && voyages.length === 0" description="暂无船舶数据" :image-size="60" />
        <div
          v-for="v in voyages" :key="v.voyage_plan_id"
          class="ship-item" :class="{ selected: selectedVoyageId === v.voyage_plan_id }"
          @click="handleShipItemClick(v)"
        >
          <div class="ship-item-top">
            <span class="ship-dot" :style="{ background: statusColor(v.ship_status) }"></span>
            <span class="ship-name">{{ v.ship_name }}</span>
            <el-tag size="small" :type="statusTagType(v.ship_status)" style="margin-left:auto">{{ v.ship_status }}</el-tag>
          </div>
          <div class="ship-route">{{ v.start_port.port_name_cn }} → {{ v.end_port.port_name_cn }}</div>
        </div>
      </div>
    </aside>

    <!-- ── Center: Map + Timeline ────────────────────── -->
    <main class="map-area">
      <div v-if="!mapReady && !mapLoadError" class="map-loading">
        <el-icon :size="36" class="spin"><Loading /></el-icon>
        <span>地图加载中…</span>
      </div>

      <el-result
        v-if="mapLoadError"
        icon="error"
        title="地图加载失败"
        sub-title="请检查 VITE_AMAP_KEY 配置或网络连接"
        style="padding-top:80px"
      >
        <template #extra>
          <el-button type="primary" @click="doInitMap">重试</el-button>
        </template>
      </el-result>

      <div ref="mapRef" class="amap-container" :style="{ opacity: mapReady ? 1 : 0 }"></div>

      <div class="timeline-overlay" v-if="mapReady && timeRange">
        <div class="timeline-inner">
          <el-button :icon="isPlaying ? VideoPause : VideoPlay" circle type="primary" size="small" @click="togglePlay" />
          <span class="vt-label">{{ formattedVirtualTime }}</span>
          <el-slider v-model="sliderValue" :min="0" :max="100" :show-tooltip="false" class="tl-slider" />
          <el-select v-model="speedMultiplier" size="small" style="width:70px">
            <el-option label="1×" :value="1" />
            <el-option label="5×" :value="5" />
            <el-option label="10×" :value="10" />
          </el-select>
        </div>
      </div>
    </main>

    <!-- ── Right: Detail Panel ───────────────────────── -->
    <aside class="right-panel">
      <div class="panel-header"><span class="panel-title">船舶详情</span></div>

      <el-empty v-if="!selectedVoyageId" description="点击船舶标记查看详情" :image-size="60" style="margin-top:40px" />
      <div v-else-if="detailLoading" class="detail-loading">
        <el-icon class="spin"><Loading /></el-icon> 加载中…
      </div>
      <div v-else-if="shipDetail" class="detail-content">
        <div class="detail-section">
          <div class="dr"><span class="dl">船舶名称</span><span class="dv">{{ shipDetail.ship.ship_name }}</span></div>
          <div class="dr"><span class="dl">IMO编号</span><span class="dv">{{ shipDetail.ship.imo_number }}</span></div>
          <div class="dr"><span class="dl">船舶状态</span><el-tag :type="statusTagType(shipDetail.ship.ship_status)" size="small">{{ shipDetail.ship.ship_status }}</el-tag></div>
          <div class="dr"><span class="dl">船舶类型</span><span class="dv">{{ shipDetail.ship.ship_type }}</span></div>
          <div class="dr" v-if="shipDetail.ship.flag_country"><span class="dl">船旗国</span><span class="dv">{{ shipDetail.ship.flag_country }}</span></div>
          <div class="dr" v-if="shipDetail.ship.gross_tonnage"><span class="dl">总吨位</span><span class="dv">{{ shipDetail.ship.gross_tonnage }} 吨</span></div>
        </div>

        <el-divider style="margin:8px 0" />
        <div class="detail-section">
          <div class="section-title">当前航次</div>
          <div class="dr"><span class="dl">起点</span><span class="dv">{{ shipDetail.voyage.start_port.port_name_cn }}</span></div>
          <div class="dr"><span class="dl">终点</span><span class="dv">{{ shipDetail.voyage.end_port.port_name_cn }}</span></div>
          <div class="dr"><span class="dl">出发</span><span class="dv">{{ fmtDate(shipDetail.voyage.planned_departure) }}</span></div>
          <div class="dr"><span class="dl">到达</span><span class="dv">{{ fmtDate(shipDetail.voyage.planned_arrival) }}</span></div>
        </div>

        <el-divider style="margin:8px 0" />
        <el-collapse v-model="expandedSections">
          <el-collapse-item name="orders" title="运输订单 & 货物">
            <el-empty v-if="!shipDetail.orders.length" description="暂无订单" :image-size="40" />
            <div v-for="o in shipDetail.orders" :key="o.order_id" class="order-card">
              <div class="dr"><span class="dl">订单</span><span class="dv">#{{ o.order_id }}</span></div>
              <div class="dr"><span class="dl">状态</span><el-tag size="small">{{ o.transport_status }}</el-tag></div>
              <div class="dr"><span class="dl">发货人</span><span class="dv">{{ o.shipper }}</span></div>
              <div class="dr"><span class="dl">收货人</span><span class="dv">{{ o.consignee }}</span></div>
              <div v-if="o.cargos.length" class="cargo-list">
                <div v-for="c in o.cargos" :key="c.cargo_id" class="cargo-item">
                  📦 {{ c.cargo_name }} ({{ c.cargo_type }})<span v-if="c.cargo_weight"> · {{ c.cargo_weight }}t</span>
                </div>
              </div>
            </div>
          </el-collapse-item>

          <el-collapse-item name="crew" title="值班船员">
            <el-empty v-if="!shipDetail.crew_on_duty.length" description="暂无排班" :image-size="40" />
            <div v-for="c in shipDetail.crew_on_duty" :key="c.schedule_id" class="dr">
              <span class="dv">{{ c.crew_name }}</span>
              <span class="dl">{{ c.crew_position }} · {{ c.shift_type }}</span>
            </div>
          </el-collapse-item>
        </el-collapse>
      </div>
    </aside>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch, onMounted } from 'vue'
import { ElMessage } from 'element-plus'
import { VideoPlay, VideoPause, Loading } from '@element-plus/icons-vue'
import { useAMap } from '@/composables/useAMap'
import { useShipTrack } from '@/composables/useShipTrack'
import { tracksAPI } from '@/utils/api'
import type { ShipDetail, TrackVoyage, TrackFilterParams } from '@/types/track'

// ── Map ──────────────────────────────────────────────────────────────────────
const mapRef      = ref<HTMLElement | null>(null)
const mapLoadError = ref(false)
const {
  mapReady, initMap: initAMap,
  addPortMarkers, addRoutePolylines,
  addShipMarker, updateShipMarker,
  clearAll, flyTo, onShipClick,
} = useAMap(mapRef)

async function doInitMap() {
  mapLoadError.value = false
  try { await initAMap() } catch { mapLoadError.value = true }
}

// ── Track data ────────────────────────────────────────────────────────────────
const {
  voyages, ports, loading, error,
  virtualTime, isPlaying, speedMultiplier,
  timeRange, sliderValue, shipPositions,
  loadOverview, applyFilter, resetFilter, togglePlay,
} = useShipTrack()

// Show API errors as toast
watch(error, msg => { if (msg) ElMessage.error(msg) })

// ── Filter ────────────────────────────────────────────────────────────────────
const filterParams    = ref<TrackFilterParams>({})
const timeRangeFilter = ref<[Date, Date] | null>(null)

function handleFilter() {
  const p: TrackFilterParams = { ...filterParams.value }
  if (timeRangeFilter.value) {
    p.time_from = timeRangeFilter.value[0].toISOString()
    p.time_to   = timeRangeFilter.value[1].toISOString()
  }
  applyFilter(p)
}
function handleReset() {
  filterParams.value    = {}
  timeRangeFilter.value = null
  resetFilter()
}

// ── Detail ────────────────────────────────────────────────────────────────────
const selectedVoyageId  = ref<number | null>(null)
const detailLoading     = ref(false)
const shipDetail        = ref<ShipDetail | null>(null)
const expandedSections  = ref<string[]>([])

async function loadDetail(shipId: number, voyageId: number) {
  detailLoading.value = true
  try {
    const res = await tracksAPI.getShipDetail(shipId, voyageId)
    shipDetail.value = res.data
  } catch { ElMessage.error('加载详情失败') }
  finally  { detailLoading.value = false }
}

function handleShipItemClick(v: TrackVoyage) {
  selectedVoyageId.value = v.voyage_plan_id
  loadDetail(v.ship_id, v.voyage_plan_id)
  const pos = shipPositions.value.find(p => p.voyage_plan_id === v.voyage_plan_id)
  if (pos) flyTo(pos.lng, pos.lat)
}

// ── Wiring: map ready → load data ─────────────────────────────────────────────
watch(mapReady, async ready => {
  if (!ready) return
  if (!voyages.value.length) await loadOverview()
})

// ── Wiring: voyages change → redraw map ───────────────────────────────────────
watch(voyages, newVoyages => {
  if (!mapReady.value) return
  clearAll()
  addPortMarkers(ports.value)
  addRoutePolylines(newVoyages)
  shipPositions.value.forEach(pos => {
    const v = newVoyages.find(v => v.voyage_plan_id === pos.voyage_plan_id)
    if (v) addShipMarker(v, pos)
  })
})

// ── Wiring: timeline ticks → update marker positions ─────────────────────────
watch(shipPositions, positions => {
  positions.forEach(pos => updateShipMarker(pos.voyage_plan_id, pos))
})

// ── Map click → load detail ───────────────────────────────────────────────────
onShipClick((shipId, voyageId) => {
  selectedVoyageId.value = voyageId
  loadDetail(shipId, voyageId)
})

// ── Helpers ───────────────────────────────────────────────────────────────────
const STATUS_COLORS: Record<string, string> = { '在航': '#1890ff', '在港': '#8c8c8c', '维修': '#f5222d' }
function statusColor(s: string): string { return STATUS_COLORS[s] || '#8c8c8c' }
function statusTagType(s: string): '' | 'success' | 'warning' | 'danger' | 'info' {
  return ({ '在航': '' as const, '在港': 'info' as const, '维修': 'danger' as const })[s] ?? 'info'
}
function fmtDate(iso: string): string {
  if (!iso) return '—'
  return new Date(iso).toLocaleString('zh-CN', { month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' })
}
const formattedVirtualTime = computed(() =>
  virtualTime.value.toLocaleString('zh-CN', {
    year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit',
  })
)

onMounted(doInitMap)
</script>

<style scoped>
.track-page { display:flex; height:calc(100vh - 60px); overflow:hidden; background:#f0f2f5; }

/* Left */
.left-panel { width:280px; flex-shrink:0; background:#fff; border-right:1px solid #e8e8e8; display:flex; flex-direction:column; overflow:hidden; }
.panel-header { display:flex; justify-content:space-between; align-items:center; padding:12px 16px 8px; border-bottom:1px solid #f0f0f0; }
.panel-title { font-size:13px; font-weight:600; color:#262626; }
.filter-form { padding:8px 12px 0; flex-shrink:0; }
.ship-list-header { display:flex; justify-content:space-between; align-items:center; padding:4px 16px; }
.ship-list { flex:1; overflow-y:auto; padding:0 8px 8px; }
.ship-item { padding:8px 10px; border-radius:6px; cursor:pointer; border:1px solid transparent; margin-bottom:4px; transition:background .15s; }
.ship-item:hover { background:#f5f5f5; }
.ship-item.selected { background:#e6f4ff; border-color:#91caff; }
.ship-item-top { display:flex; align-items:center; gap:6px; }
.ship-dot { width:8px; height:8px; border-radius:50%; flex-shrink:0; }
.ship-name { font-size:13px; font-weight:500; color:#262626; }
.ship-route { font-size:11px; color:#8c8c8c; margin-top:3px; padding-left:14px; }

/* Center */
.map-area { flex:1; position:relative; overflow:hidden; }
.amap-container { width:100%; height:100%; transition:opacity .3s; }
.map-loading { position:absolute; inset:0; display:flex; flex-direction:column; align-items:center; justify-content:center; gap:12px; background:#fafafa; color:#595959; font-size:14px; z-index:10; }
.timeline-overlay { position:absolute; bottom:20px; left:50%; transform:translateX(-50%); z-index:200; width:min(600px, 90%); }
.timeline-inner { display:flex; align-items:center; gap:10px; background:rgba(255,255,255,.92); backdrop-filter:blur(4px); border-radius:24px; padding:8px 16px; box-shadow:0 4px 16px rgba(0,0,0,.15); }
.vt-label { font-size:12px; color:#595959; white-space:nowrap; min-width:130px; }
.tl-slider { flex:1; }

/* Right */
.right-panel { width:340px; flex-shrink:0; background:#fff; border-left:1px solid #e8e8e8; display:flex; flex-direction:column; overflow-y:auto; }
.detail-loading { display:flex; align-items:center; gap:8px; padding:20px; color:#595959; font-size:13px; }
.detail-content { padding:0 16px 16px; }
.detail-section { padding:8px 0; }
.section-title { font-size:12px; font-weight:600; color:#8c8c8c; margin-bottom:6px; }
.dr { display:flex; justify-content:space-between; align-items:center; padding:4px 0; font-size:13px; }
.dl { color:#8c8c8c; flex-shrink:0; min-width:60px; }
.dv { color:#262626; text-align:right; word-break:break-all; }
.order-card { background:#fafafa; border-radius:6px; padding:8px 10px; margin-bottom:8px; border:1px solid #f0f0f0; }
.cargo-list { margin-top:6px; padding-top:6px; border-top:1px solid #f0f0f0; }
.cargo-item { font-size:12px; color:#595959; padding:2px 0; }
.spin { animation:spin 1s linear infinite; }
@keyframes spin { from { transform:rotate(0deg); } to { transform:rotate(360deg); } }
</style>
