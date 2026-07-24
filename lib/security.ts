export const AUTH_ROLES = ["usuario", "colaborador", "soportista", "supervisor"] as const

export type AuthRole = (typeof AUTH_ROLES)[number]

export function normalizeRole(role: unknown): string {
  return String(role ?? "").trim().toLowerCase()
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
  return normalizeRole(readStorageItem("userRole"))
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
