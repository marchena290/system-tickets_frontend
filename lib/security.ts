export const AUTH_ROLES = ["usuario", "colaborador", "soportista", "supervisor"] as const

export type AuthRole = (typeof AUTH_ROLES)[number]

export function normalizeRole(role: unknown): string {
  return String(role ?? "").trim().toLowerCase()
}

function decodeJwtPayload(token: string): Record<string, unknown> | null {
  const parts = token.split(".")
  if (parts.length < 2) return null

  try {
    const normalized = parts[1].replace(/-/g, "+").replace(/_/g, "/")
    const padded = normalized + "=".repeat((4 - (normalized.length % 4)) % 4)
    const decoded = atob(padded)
    return JSON.parse(decoded) as Record<string, unknown>
  } catch {
    return null
  }
}

function extractRoleFromValue(value: unknown, allowDisplayName = false): string {
  if (typeof value === "string" || typeof value === "number" || typeof value === "boolean") {
    return normalizeRole(value)
  }

  if (!value || typeof value !== "object") return ""

  const record = value as Record<string, unknown>

  const directCandidates = [record.role, record.rol, record.roleName, record.rolNombre, record.nombreRol]
  for (const candidate of directCandidates) {
    const extracted = extractRoleFromValue(candidate, true)
    if (extracted) return extracted
  }

  if (allowDisplayName) {
    const displayCandidates = [record.name, record.nombre]
    for (const candidate of displayCandidates) {
      if (typeof candidate === "string" || typeof candidate === "number" || typeof candidate === "boolean") {
        const normalized = normalizeRole(candidate)
        if (normalized) return normalized
      }
    }
  }

  return ""
}

export function extractRoleName(source: unknown): string {
  if (typeof source === "string") {
    const trimmed = source.trim()
    if (!trimmed) return ""

    if (trimmed.split(".").length === 3) {
      const payload = decodeJwtPayload(trimmed)
      if (payload) {
        const payloadRole = extractRoleFromValue(payload)
        if (payloadRole) return payloadRole
      }
    }

    return normalizeRole(trimmed)
  }

  return extractRoleFromValue(source)
}

export function sanitizeTextInput(value: string, options?: { preserveNewlines?: boolean }): string {
  const preserveNewlines = options?.preserveNewlines ?? false
  const normalized = String(value ?? "")
    .replace(/[\u0000-\u001F\u007F]/g, preserveNewlines ? "\n" : " ")
    .replace(preserveNewlines ? /[\t\v\f\r]+/g : /\s+/g, " ")

  return preserveNewlines
    ? normalized
        .replace(/\n{3,}/g, "\n\n")
        .replace(/[ \t]+\n/g, "\n")
        .replace(/\n[ \t]+/g, "\n")
        .trim()
    : normalized.trim()
}

function readStorageItem(key: string): string | null {
  if (typeof window === "undefined") return null

  try {
    return window.localStorage.getItem(key)
  } catch {
    return null
  }
}

export function readStoredJson<T>(key: string): T | null {
  const raw = readStorageItem(key)
  if (!raw) return null

  try {
    return JSON.parse(raw) as T
  } catch {
    return null
  }
}

export function readStoredRole(): string {
  const storedUser = readStoredJson<Record<string, unknown>>("user")
  const roleFromUser = extractRoleName(storedUser)
  if (roleFromUser) return roleFromUser

  const storedRole = normalizeRole(readStorageItem("userRole"))
  if (storedRole) return storedRole

  return extractRoleName(readStorageItem("access_token"))
}

export function readStoredUserName(): string {
  const storedName = readStorageItem("userName")
  if (storedName) return storedName

  const user = readStoredJson<{ nombreCompleto?: string; nombre?: string }>("user")
  return String(user?.nombreCompleto || user?.nombre || "")
}

export function readStoredUser<T extends { id?: number; userId?: number } = { id?: number; userId?: number }>(): T | null {
  return readStoredJson<T>("user")
}
