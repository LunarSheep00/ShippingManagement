import { ref, onUnmounted } from 'vue'
import type { Ref } from 'vue'
import AMapLoader from '@amap/amap-jsapi-loader'
import type { TrackPort, TrackVoyage } from '@/types/track'

const SHIP_COLORS: Record<string, string> = {
  '在航': '#1890ff',
  '在港': '#8c8c8c',
  '维修': '#f5222d',
}

function shipContent(status: string, name: string): string {
  const c = SHIP_COLORS[status] || '#1890ff'
  return `<div title="${name}" style="width:22px;height:22px;background:${c};border-radius:50%;border:2px solid #fff;display:flex;align-items:center;justify-content:center;font-size:11px;box-shadow:0 2px 6px rgba(0,0,0,.35);cursor:pointer;">🚢</div>`
}

function portContent(portType: number | undefined): string {
  const c = portType === 1 ? '#13c2c2' : '#722ed1'
  return `<div style="width:10px;height:10px;background:${c};border-radius:50%;border:1.5px solid #fff;box-shadow:0 1px 3px rgba(0,0,0,.3);"></div>`
}

export function useAMap(containerRef: Ref<HTMLElement | null>) {
  const mapReady = ref(false)
  let AMap: any = null
  let map: any = null
  const shipMarkers    = new Map<number, any>()
  const routePolylines = new Map<number, any>()
  const portMarkers    = new Map<number, any>()
  let clickCb: ((shipId: number, voyageId: number) => void) | null = null

  // Throws on failure — let caller handle the error
  async function initMap() {
    if (!containerRef.value) return
    AMap = await AMapLoader.load({
      key: import.meta.env.VITE_AMAP_KEY as string,
      version: '2.0',
      plugins: ['AMap.Scale', 'AMap.ToolBar'],
    })
    map = new AMap.Map(containerRef.value, {
      zoom: 5,
      center: [116.39, 33.0],
      mapStyle: 'amap://styles/normal',
      resizeEnable: true,
    })
    map.addControl(new AMap.Scale())
    map.addControl(new AMap.ToolBar({ position: 'RB' }))
    mapReady.value = true
  }

  function addPortMarkers(ports: TrackPort[]) {
    if (!map || !AMap) return
    ports.forEach(port => {
      if (portMarkers.has(port.port_id)) return
      const m = new AMap.Marker({
        position: new AMap.LngLat(port.longitude, port.latitude),
        content:  portContent(port.port_type),
        offset:   new AMap.Pixel(-5, -5),
        title:    port.port_name_cn,
        zIndex:   10,
      })
      m.setMap(map)
      portMarkers.set(port.port_id, m)
    })
  }

  function addRoutePolylines(voyages: TrackVoyage[]) {
    if (!map || !AMap) return
    voyages.forEach(v => {
      if (routePolylines.has(v.voyage_plan_id)) return
      const done = !!v.actual_arrival
      const path = (v.track_coords && v.track_coords.length >= 2)
        ? v.track_coords.map(([lng, lat]: [number, number]) => new AMap.LngLat(lng, lat))
        : [
            new AMap.LngLat(v.start_port.longitude, v.start_port.latitude),
            new AMap.LngLat(v.end_port.longitude,   v.end_port.latitude),
          ]
      const p = new AMap.Polyline({
        path,
        strokeColor:   done ? '#52c41a' : '#1890ff',
        strokeWeight:  2,
        strokeStyle:   done ? 'solid' : 'dashed',
        strokeOpacity: 0.7,
        zIndex:        20,
      })
      p.setMap(map)
      routePolylines.set(v.voyage_plan_id, p)
    })
  }

  function addShipMarker(voyage: TrackVoyage, pos: { lng: number; lat: number }) {
    if (!map || !AMap || shipMarkers.has(voyage.voyage_plan_id)) return
    const m = new AMap.Marker({
      position: new AMap.LngLat(pos.lng, pos.lat),
      content:  shipContent(voyage.ship_status, voyage.ship_name),
      offset:   new AMap.Pixel(-11, -11),
      zIndex:   100,
    })
    m.setMap(map)
    m.on('click', () => clickCb?.(voyage.ship_id, voyage.voyage_plan_id))
    shipMarkers.set(voyage.voyage_plan_id, m)
  }

  function updateShipMarker(voyagePlanId: number, pos: { lng: number; lat: number }) {
    const m = shipMarkers.get(voyagePlanId)
    if (!m || !AMap) return
    m.setPosition(new AMap.LngLat(pos.lng, pos.lat))
  }

  function clearAll() {
    shipMarkers.forEach(m => m.setMap(null))
    routePolylines.forEach(p => p.setMap(null))
    portMarkers.forEach(m => m.setMap(null))
    shipMarkers.clear()
    routePolylines.clear()
    portMarkers.clear()
  }

  function flyTo(lng: number, lat: number) {
    map?.setCenter(new AMap.LngLat(lng, lat))
  }

  function onShipClick(cb: (shipId: number, voyageId: number) => void) {
    clickCb = cb
  }

  onUnmounted(() => {
    clearAll()
    map?.destroy()
    map = null
  })

  return {
    mapReady, initMap,
    addPortMarkers, addRoutePolylines,
    addShipMarker, updateShipMarker,
    clearAll, flyTo, onShipClick,
  }
}
