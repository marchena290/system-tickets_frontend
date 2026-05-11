// Convert seconds into a human-readable string (días, horas, minutos)
export function formatSecondsToTime(totalSeconds: number | null | undefined): string {
  if (totalSeconds === null || totalSeconds === undefined || isNaN(Number(totalSeconds))) return '--'
  let secs = Number(totalSeconds)

  if (secs < 60) {
    return `${Math.round(secs)} segundos`
  }

  const days = Math.floor(secs / (3600 * 24))
  secs %= (3600 * 24)
  const hours = Math.floor(secs / 3600)
  secs %= 3600
  const minutes = Math.floor(secs / 60)

  const parts: string[] = []
  if (days > 0) parts.push(`${days} días`)
  if (hours > 0) parts.push(`${hours} horas`)
  // show minutes only when it's useful and keep output concise (max 2 parts)
  if (minutes > 0 && parts.length < 2) parts.push(`${minutes} minutos`)

  return parts.length > 0 ? parts.join(', ') : 'Menos de 1 minuto'
}

export default formatSecondsToTime
