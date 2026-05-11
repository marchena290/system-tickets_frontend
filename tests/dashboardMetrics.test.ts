import { describe, it, expect } from 'vitest'
import { isToday, computeSupporterMetrics } from '../lib/utils/dashboardMetrics'

describe('isToday util', () => {
  it('returns true for today', () => {
    const now = new Date()
    expect(isToday(now)).toBe(true)
  })

  it('returns false for yesterday', () => {
    const d = new Date()
    d.setDate(d.getDate() - 1)
    expect(isToday(d)).toBe(false)
  })
})

describe('computeSupporterMetrics', () => {
  it('calculates assigned, pending and resolvedToday correctly', () => {
    const today = new Date().toISOString()
    const yesterday = new Date()
    yesterday.setDate(yesterday.getDate() - 1)
    const yesterdayIso = yesterday.toISOString()

    const tickets = [
      { id: 1, assignedTo: { id: 10 }, status: 'EN_PROGRESO', updatedAt: today },
      { id: 2, assignedTo: { id: 10 }, status: 'FINALIZADO', updatedAt: today },
      { id: 3, assignedTo: { id: 20 }, status: 'FINALIZADO', updatedAt: today },
      { id: 4, assignedTo: { id: 10 }, status: 'FINALIZADO', updatedAt: yesterdayIso },
    ]

    const { assignedCount, pendingCount, resolvedTodayCount } = computeSupporterMetrics(tickets, 10)

    expect(assignedCount).toBe(3)
    expect(pendingCount).toBe(1)
    // Now counts team resolutions for today (id 2 and id 3)
    expect(resolvedTodayCount).toBe(2)
  })
})
