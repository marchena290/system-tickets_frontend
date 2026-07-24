// Default to the backend port (4200) used in this workspace. Override with NEXT_PUBLIC_API_URL if needed.
export const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4200"

export const API_ENDPOINTS = {
  // Auth
  LOGIN: "/auth/login",
  REGISTER: "/auth/register",

  // Tickets
  TICKETS: "/tickets",
  TICKET_BY_ID: (id: number) => `/tickets/${id}`,

  // Tracking
  TRACKING: "/tracking",
  TRACKING_BY_TICKET: (ticketId: number) => `/tracking/ticket/${ticketId}`,

  // Reports
  REPORTS_BY_STATUS: "/reports/tickets/by-status", // ✨ Opción 1: Recomiendo usar la ruta correcta de tu controlador
  REPORTS_BY_USER: "/reports/tickets/by-user",     // ✨ Opción 2: Recomiendo usar la ruta correcta de tu controlador
  REPORTS_BY_SOPORTISTA: "/reports/tickets/by-soportista", // ⬅️ CAMBIO CRUCIAL (Reemplaza '-' por '/')
  REPORTS_SUMMARY: "/reports/tickets/summary",
}

function readAccessToken(): string | null {
  if (typeof window === "undefined") return null

  try {
    return window.localStorage.getItem("access_token")
  } catch {
    return null
  }
}

export function getAuthHeaders() {
  const token = readAccessToken()
  return {
    "Content-Type": "application/json",
    ...(token && { Authorization: `Bearer ${token}` }),
  }
}
