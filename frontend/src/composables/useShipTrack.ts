import { ref, computed, onUnmounted } from 'vue'
import { tracksAPI } from '@/utils/api'
import { interpolatePosition } from './trackMath'
import type { TrackVoyage, TrackPort, TrackFilterParams, ShipPosition } from '@/types/track'

// 1 real ms → 60 virtual ms  →  1 real second = 1 virtual minute (60× faster)
const TIME_SCALE_FACTOR = 60
const TICK_MS = 16

export function useShipTrack() {
  const voyages = ref<TrackVoyage[]>([])
  const ports   = ref<TrackPort[]>([])
  const loading = ref(false)
  const error   = ref<string | null>(null)

  const virtualTime     = ref<Date>(new Date())
  const isPlaying       = ref(false)
  const speedMultiplier = ref<1 | 5 | 10>(1)

  const timeRange = computed(() => {
    if (!voyages.value.length) return null
    const deps = voyages.value.map(v => new Date(v.planned_departure).getTime())
    const arrs = voyages.value.map(v => new Date(v.planned_arrival).getTime())
    return { min: new Date(Math.min(...deps)), max: new Date(Math.max(...arrs)) }
  })

  // [0, 100] slider ↔ virtualTime within timeRange
  const sliderValue = computed({
    get(): number {
      if (!timeRange.value) return 0
      const { min, max } = timeRange.value
      const total = max.getTime() - min.getTime()
      if (total === 0) return 0
      return Math.round(((virtualTime.value.getTime() - min.getTime()) / total) * 100)
    },
    set(val: number) {
      if (!timeRange.value) return
      const { min, max } = timeRange.value
      virtualTime.value = new Date(min.getTime() + (val / 100) * (max.getTime() - min.getTime()))
    },
  })

  const shipPositions = computed<ShipPosition[]>(() =>
    voyages.value.map(v => ({
      voyage_plan_id: v.voyage_plan_id,
      ...interpolatePosition(v, virtualTime.value),
    }))
  )

  let intervalId: ReturnType<typeof setInterval> | null = null

  function stopPlayback() {
    if (intervalId !== null) { clearInterval(intervalId); intervalId = null }
  }

  function startPlayback() {
    if (intervalId !== null) return
    intervalId = setInterval(() => {
      if (!isPlaying.value || !timeRange.value) return
      const next = new Date(virtualTime.value.getTime() + TICK_MS * speedMultiplier.value * TIME_SCALE_FACTOR)
      if (next >= timeRange.value.max) {
        virtualTime.value = timeRange.value.max
        isPlaying.value = false
        stopPlayback()
        return
      }
      virtualTime.value = next
    }, TICK_MS)
  }

  function togglePlay() {
    isPlaying.value = !isPlaying.value
    if (isPlaying.value) {
      if (timeRange.value && virtualTime.value >= timeRange.value.max) {
        virtualTime.value = timeRange.value.min
      }
      startPlayback()
    } else {
      stopPlayback()
    }
  }

  async function loadOverview() {
    loading.value = true; error.value = null
    try {
      const res = await tracksAPI.getOverview()
      ports.value   = res.data.ports
      voyages.value = res.data.voyages
      if (timeRange.value) virtualTime.value = timeRange.value.min
    } catch {
      error.value = '加载轨迹数据失败'
    } finally {
      loading.value = false
    }
  }

  async function applyFilter(params: TrackFilterParams) {
    loading.value = true; error.value = null
    stopPlayback(); isPlaying.value = false
    try {
      const res = await tracksAPI.filter(params)
      voyages.value = res.data
      if (timeRange.value) virtualTime.value = timeRange.value.min
    } catch {
      error.value = '筛选失败'
    } finally {
      loading.value = false
    }
  }

  onUnmounted(stopPlayback)

  return {
    voyages, ports, loading, error,
    virtualTime, isPlaying, speedMultiplier,
    timeRange, sliderValue, shipPositions,
    loadOverview, applyFilter,
    resetFilter: loadOverview,
    togglePlay,
  }
}
