import { API_URL, API_ENDPOINTS, getAuthHeaders } from "./config"
import type { Tracking, CreateTrackingDto } from "@/types/api"

export const TrackingService = {
  async create(data: CreateTrackingDto): Promise<Tracking> {
    const response = await fetch(`${API_URL}${API_ENDPOINTS.TRACKING}`, {
      method: "POST",
      headers: getAuthHeaders(),
      body: JSON.stringify(data),
    })

    if (!response.ok) {
      let errorBody: any = null
      try {
        errorBody = await response.json()
      } catch (e) {
        try {
          errorBody = await response.text()
        } catch (e) {
          // ignore
        }
      }

      const message = (errorBody && (errorBody.message || errorBody)) || `Error al crear seguimiento (status ${response.status})`
      throw new Error(message)
    }

    return response.json()
  },

  async getByTicket(ticketId: number): Promise<Tracking[]> {
    const response = await fetch(`${API_URL}${API_ENDPOINTS.TRACKING_BY_TICKET(ticketId)}`, {
      method: "GET",
      headers: getAuthHeaders(),
    })

    if (!response.ok) {
      throw new Error("Error al obtener seguimientos")
    }

    return response.json()
  },
}
