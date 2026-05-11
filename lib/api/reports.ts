import { API_URL, API_ENDPOINTS, getAuthHeaders } from "./config"
import type { ReportTicketsByStatus, ReportTicketsByUser, ReportSummary } from "@/types/api"

export const ReportsService = {
  async getTicketsByStatus(): Promise<ReportTicketsByStatus[]> {
    const response = await fetch(`${API_URL}${API_ENDPOINTS.REPORTS_BY_STATUS}`, {
      method: "GET",
      headers: getAuthHeaders(),
    })

    if (!response.ok) {
      const errText = await response.text().catch(() => '')
      const e: any = new Error("Error al obtener reporte por estado")
      e.status = response.status
      e.body = errText
      throw e
    }

    return response.json()
  },

  async getTicketsByUser(): Promise<ReportTicketsByUser[]> {
    const response = await fetch(`${API_URL}${API_ENDPOINTS.REPORTS_BY_USER}`, {
      method: "GET",
      headers: getAuthHeaders(),
    })

    if (!response.ok) {
      const errText = await response.text().catch(() => '')
      const e: any = new Error("Error al obtener reporte por usuario")
      e.status = response.status
      e.body = errText
      throw e
    }

    return response.json()
  },

  // Fetch tickets grouped by soportista. Accept optional start/end ISO dates
  // If dates are not provided, no query params are appended (historic/global report).
  async getTicketsBySoportista(startDate?: string, endDate?: string): Promise<ReportTicketsByUser[]> {
    const url = new URL(`${API_URL}${API_ENDPOINTS.REPORTS_BY_SOPORTISTA}`)
    if (startDate) url.searchParams.append('startDate', startDate)
    if (endDate) url.searchParams.append('endDate', endDate)

    const response = await fetch(url.toString(), {
      method: "GET",
      headers: getAuthHeaders(),
    })

    if (!response.ok) {
      const errText = await response.text().catch(() => '')
      console.error("ReportsService.getTicketsBySoportista failed", { status: response.status, body: errText })
      const e: any = new Error("Error al obtener reporte por soportista")
      e.status = response.status
      e.body = errText
      throw e
    }

    return response.json()
  },

  async getSummary(): Promise<ReportSummary> {
    const response = await fetch(`${API_URL}${API_ENDPOINTS.REPORTS_SUMMARY}`, {
      method: "GET",
      headers: getAuthHeaders(),
    })

    if (!response.ok) {
      const errText = await response.text().catch(() => '')
      console.error("ReportsService.getSummary failed", { status: response.status, body: errText })
      const e: any = new Error("Error al obtener resumen")
      e.status = response.status
      e.body = errText
      throw e
    }

    return response.json()
  },
}
