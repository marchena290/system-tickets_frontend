// Utilities for dashboard metrics
export const isToday = (date: Date): boolean => {
  if (!date || !(date instanceof Date) || isNaN(date.getTime())) return false
  const today = new Date()
  return (
    date.getDate() === today.getDate() &&
    date.getMonth() === today.getMonth() &&
    date.getFullYear() === today.getFullYear()
  )
}

export function computeSupporterMetrics(tickets: any[], userLoggedInId: any) {
  const getAssignedId = (t: any) => {
    if (!t) return null
    if (t.assignedTo && (t.assignedTo.id !== undefined)) return t.assignedTo.id
    if (t.assigned_id !== undefined) return t.assigned_id
    if (t.assignedId !== undefined) return t.assignedId
    return null
  }

  const assignedTicketsToMe = (tickets || []).filter((t) => {
    const aid = getAssignedId(t)
    // loose equality to tolerate string/number ids
    return aid != null && aid == userLoggedInId
  })

  const assignedCount = assignedTicketsToMe.length

  const pendingCount = assignedTicketsToMe.filter((t) => {
    const status = (t.status || '').toString().toUpperCase()
    return status !== 'FINALIZADO'
  }).length

  const resolvedTodayCount = (tickets || []).filter((t) => {
    const status = (t.status || '').toString().toUpperCase()
    if (status !== 'FINALIZADO') return false

    // Accept several possible date fields for resolution in case backend uses a different name
    const updatedAtRaw = t.updatedAt || t.ultimaActualizacion || t.ultima_actualizacion || t.resolvedAt || t.closedAt || t.fechaResolucion || t.resolved_at || t.closed_at
    if (!updatedAtRaw) return false
    const updated = new Date(updatedAtRaw)
    if (isNaN(updated.getTime())) return false
    return isToday(updated)
  }).length

  return { assignedCount, pendingCount, resolvedTodayCount }
}

export default { isToday, computeSupporterMetrics }
