import { describe, it, expect } from 'vitest'
import { clampRatio, interpolatePosition, interpolateAlongPolyline } from '../trackMath'

describe('clampRatio', () => {
  it('returns 0 for negative value', () => {
    expect(clampRatio(-0.5)).toBe(0)
  })
  it('returns 1 for value > 1', () => {
    expect(clampRatio(1.5)).toBe(1)
  })
  it('returns value unchanged when in [0,1]', () => {
    expect(clampRatio(0.5)).toBe(0.5)
  })
  it('returns 0 at exactly 0', () => {
    expect(clampRatio(0)).toBe(0)
  })
  it('returns 1 at exactly 1', () => {
    expect(clampRatio(1)).toBe(1)
  })
})

describe('interpolatePosition', () => {
  const voyage = {
    start_port: { port_id: 1, port_name_cn: '上海港', latitude: 31.23, longitude: 121.47 },
    end_port:   { port_id: 2, port_name_cn: '宁波港', latitude: 29.87, longitude: 121.55 },
    planned_departure: '2024-01-01T00:00:00.000Z',
    planned_arrival:   '2024-01-01T04:00:00.000Z',
  }

  it('returns start position at departure time', () => {
    const r = interpolatePosition(voyage, new Date('2024-01-01T00:00:00.000Z'))
    expect(r.lng).toBeCloseTo(121.47, 4)
    expect(r.lat).toBeCloseTo(31.23, 4)
  })
  it('returns end position at arrival time', () => {
    const r = interpolatePosition(voyage, new Date('2024-01-01T04:00:00.000Z'))
    expect(r.lng).toBeCloseTo(121.55, 4)
    expect(r.lat).toBeCloseTo(29.87, 4)
  })
  it('returns midpoint at halfway time', () => {
    const r = interpolatePosition(voyage, new Date('2024-01-01T02:00:00.000Z'))
    expect(r.lng).toBeCloseTo((121.47 + 121.55) / 2, 4)
    expect(r.lat).toBeCloseTo((31.23 + 29.87) / 2, 4)
  })
  it('clamps to start when before departure', () => {
    const r = interpolatePosition(voyage, new Date('2023-12-31T00:00:00.000Z'))
    expect(r.lng).toBeCloseTo(121.47, 4)
    expect(r.lat).toBeCloseTo(31.23, 4)
  })
  it('clamps to end when after arrival', () => {
    const r = interpolatePosition(voyage, new Date('2024-01-02T00:00:00.000Z'))
    expect(r.lng).toBeCloseTo(121.55, 4)
    expect(r.lat).toBeCloseTo(29.87, 4)
  })
  it('returns 25% position at 1 hour into 4-hour voyage', () => {
    const r = interpolatePosition(voyage, new Date('2024-01-01T01:00:00.000Z'))
    expect(r.lng).toBeCloseTo(121.47 + (121.55 - 121.47) * 0.25, 4)
    expect(r.lat).toBeCloseTo(31.23  + (29.87  - 31.23)  * 0.25, 4)
  })
  it('uses polyline interpolation when track_coords is present', () => {
    const voyageWithTrack = {
      ...voyage,
      track_coords: [[0, 0], [10, 0]] as [number, number][],
    }
    // At midway time, ratio=0.5 → midpoint of track = {lng:5, lat:0}
    const r = interpolatePosition(voyageWithTrack, new Date('2024-01-01T02:00:00.000Z'))
    expect(r.lng).toBeCloseTo(5, 4)
    expect(r.lat).toBeCloseTo(0, 4)
  })
})

describe('interpolateAlongPolyline', () => {
  it('returns first point at ratio=0', () => {
    const r = interpolateAlongPolyline([[0, 0], [10, 0]], 0)
    expect(r.lng).toBeCloseTo(0, 4)
    expect(r.lat).toBeCloseTo(0, 4)
  })

  it('returns last point at ratio=1', () => {
    const r = interpolateAlongPolyline([[0, 0], [10, 0]], 1)
    expect(r.lng).toBeCloseTo(10, 4)
    expect(r.lat).toBeCloseTo(0, 4)
  })

  it('returns midpoint at ratio=0.5 for two-point line', () => {
    const r = interpolateAlongPolyline([[0, 0], [10, 0]], 0.5)
    expect(r.lng).toBeCloseTo(5, 4)
    expect(r.lat).toBeCloseTo(0, 4)
  })

  it('returns second point at ratio=0.5 for equal-length L-shaped polyline', () => {
    // [[0,0],[10,0],[10,10]]: seg1=10, seg2=10, total=20, target=10 → end of seg1 = (10,0)
    const r = interpolateAlongPolyline([[0, 0], [10, 0], [10, 10]], 0.5)
    expect(r.lng).toBeCloseTo(10, 4)
    expect(r.lat).toBeCloseTo(0, 4)
  })

  it('clamps to last point when ratio > 1', () => {
    const r = interpolateAlongPolyline([[0, 0], [10, 0]], 1.5)
    expect(r.lng).toBeCloseTo(10, 4)
    expect(r.lat).toBeCloseTo(0, 4)
  })

  it('clamps to first point when ratio < 0', () => {
    const r = interpolateAlongPolyline([[0, 0], [10, 0]], -0.5)
    expect(r.lng).toBeCloseTo(0, 4)
    expect(r.lat).toBeCloseTo(0, 4)
  })

  it('returns {lng:0, lat:0} for fewer than 2 points', () => {
    const r = interpolateAlongPolyline([[5, 3]], 0.5)
    expect(r.lng).toBeCloseTo(0, 4)
    expect(r.lat).toBeCloseTo(0, 4)
  })
})
