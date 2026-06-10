import type { TrackVoyage } from '@/types/track'

/** Clamps value to [0, 1]. */
export function clampRatio(value: number): number {
  return Math.max(0, Math.min(1, value))
}

/** Linear interpolation between two {longitude, latitude} points. */
export function interpolateLinear(
  start: { longitude: number; latitude: number },
  end:   { longitude: number; latitude: number },
  ratio: number,
): { lng: number; lat: number } {
  return {
    lng: start.longitude + (end.longitude - start.longitude) * ratio,
    lat: start.latitude  + (end.latitude  - start.latitude)  * ratio,
  }
}

/**
 * Interpolates a position along a polyline at distance ratio [0, 1].
 * Uses Euclidean distance between coordinate pairs (sufficient accuracy
 * for ship animation; ~0.1% error vs. great-circle on transoceanic routes).
 * Returns {lng: 0, lat: 0} defensively when coords has fewer than 2 points.
 *
 * @param coords  Array of [longitude, latitude] pairs — AMap convention.
 * @param ratio   Progress along total polyline length, clamped to [0, 1].
 */
export function interpolateAlongPolyline(
  coords: [number, number][],
  ratio: number,
): { lng: number; lat: number } {
  if (coords.length < 2) return { lng: 0, lat: 0 }

  const clamped = clampRatio(ratio)

  // Compute Euclidean length of each segment
  const segLengths: number[] = []
  for (let i = 0; i < coords.length - 1; i++) {
    const dx = coords[i + 1][0] - coords[i][0]
    const dy = coords[i + 1][1] - coords[i][1]
    segLengths.push(Math.sqrt(dx * dx + dy * dy))
  }

  const totalLength = segLengths.reduce((a, b) => a + b, 0)
  if (totalLength === 0) return { lng: coords[0][0], lat: coords[0][1] }

  const targetDist = clamped * totalLength
  let cumulative = 0

  for (let i = 0; i < segLengths.length; i++) {
    if (targetDist <= cumulative + segLengths[i]) {
      const localRatio = segLengths[i] === 0
        ? 0
        : (targetDist - cumulative) / segLengths[i]
      return {
        lng: coords[i][0] + (coords[i + 1][0] - coords[i][0]) * localRatio,
        lat: coords[i][1] + (coords[i + 1][1] - coords[i][1]) * localRatio,
      }
    }
    cumulative += segLengths[i]
  }

  // Fallback: floating-point edge case at exactly ratio=1
  return { lng: coords[coords.length - 1][0], lat: coords[coords.length - 1][1] }
}

type VoyageSlice = Pick<TrackVoyage,
  'start_port' | 'end_port' | 'planned_departure' | 'planned_arrival' | 'track_coords'>

/**
 * Returns the ship's {lng, lat} at virtualTime.
 * If the voyage has track_coords (≥2 points), interpolates along the polyline.
 * Otherwise falls back to straight-line interpolation between start and end ports.
 */
export function interpolatePosition(
  voyage: VoyageSlice,
  virtualTime: Date,
): { lng: number; lat: number } {
  const dep = new Date(voyage.planned_departure).getTime()
  const arr = new Date(voyage.planned_arrival).getTime()
  const now = virtualTime.getTime()
  const ratio = clampRatio((now - dep) / (arr - dep))

  if (voyage.track_coords && voyage.track_coords.length >= 2) {
    return interpolateAlongPolyline(voyage.track_coords, ratio)
  }
  return interpolateLinear(voyage.start_port, voyage.end_port, ratio)
}
