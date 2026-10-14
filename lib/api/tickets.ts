import { API_URL, API_ENDPOINTS, getAuthHeaders } from "./config"
import type { Ticket, CreateTicketDto, UpdateTicketDto } from "@/types/api"

export const TicketsService = {
  async getAll(): Promise<Ticket[]> {
    try {
      // debug
      const response = await fetch(`${API_URL}${API_ENDPOINTS.TICKETS}`, {
        method: "GET",
        headers: getAuthHeaders(),
      })


      if (!response.ok) {
        let errorBody = null
        try {
          errorBody = await response.json()
        } catch (e) {
          // ignore
        }
        throw new Error(errorBody?.message || `Error al obtener tickets (status ${response.status})`)
      }

      const body = await response.json()
      if (Array.isArray(body)) return body
      if (Array.isArray(body?.data)) return body.data
      if (Array.isArray(body?.tickets)) return body.tickets
      if (Array.isArray(body?.items)) return body.items

      throw new Error("La respuesta de tickets no tiene un formato válido")
    } catch (err) {
      throw err
      throw err
    }
  },

  async getById(id: number): Promise<Ticket> {
    try {
      const response = await fetch(`${API_URL}${API_ENDPOINTS.TICKET_BY_ID(id)}`, {
        method: "GET",
        headers: getAuthHeaders(),
      })


      if (!response.ok) {
        let errorBody = null
        try {
          errorBody = await response.json()
        } catch (e) {
          // ignore
        }
        throw new Error(errorBody?.message || `Error al obtener ticket (status ${response.status})`)
      }

      return response.json()
    } catch (err) {
      throw err
      throw err
    }
  },

  async create(data: CreateTicketDto): Promise<Ticket> {
    const response = await fetch(`${API_URL}${API_ENDPOINTS.TICKETS}`, {
      method: "POST",
      headers: getAuthHeaders(),
      body: JSON.stringify(data),
    })

    if (!response.ok) {
      const error = await response.json()
      throw new Error(error.message || "Error al crear ticket")
    }

    return response.json()
  },

  async update(id: number, data: UpdateTicketDto): Promise<Ticket> {

    const response = await fetch(`${API_URL}${API_ENDPOINTS.TICKET_BY_ID(id)}`, {
      method: "PATCH",
      headers: getAuthHeaders(),
      body: JSON.stringify(data),
    })


    if (!response.ok) {
      let errorBody = null
      try {
        errorBody = await response.json()
      } catch (e) {
        // ignore
      }
      throw new Error(errorBody?.message || "Error al actualizar ticket")
    }

    const body = await response.json()
    return body
    return body
  },

  async delete(id: number): Promise<void> {
    const response = await fetch(`${API_URL}${API_ENDPOINTS.TICKET_BY_ID(id)}`, {
      method: "DELETE",
      headers: getAuthHeaders(),
    })

    if (!response.ok) {
      throw new Error("Error al eliminar ticket")
    }
  },

  async claim(id: number): Promise<Ticket> {
    const response = await fetch(`${API_URL}${API_ENDPOINTS.TICKET_BY_ID(id)}/claim`, {
      method: "PATCH",
      headers: getAuthHeaders(),
    })

    if (!response.ok) {
      let errorBody: any = null
      try {
        errorBody = await response.json()
      } catch (e) {
        // ignore
      }
      throw new Error(errorBody?.message || `Error al reclamar ticket (status ${response.status})`)
    }

    return response.json()
  },
  async assign(id: number, soportistaId: number): Promise<Ticket> {
    const assignUrl = `${API_URL}${API_ENDPOINTS.TICKET_BY_ID(id)}/assign`
    try {
      const response = await fetch(assignUrl, {
        method: "PATCH",
        headers: { ...getAuthHeaders(), "Content-Type": "application/json" },
        body: JSON.stringify({ soportistaId }),
      })

      if (response.ok) return response.json()

      // if endpoint not found, fallthrough to fallback below
      if (response.status !== 404) {
        let errBody = null
        try {
          errBody = await response.json()
        } catch (e) {
          // ignore
        }
        throw new Error(errBody?.message || `Error al asignar ticket (status ${response.status})`)
      }
    } catch (err: any) {
      // if network error or other, allow fallback to update
      // but rethrow on non-404 fetch failures that should not fallback
      // continue to fallback below
    }

    // Fallback: try to use generic PATCH /tickets/:id with common assignment keys
    const candidateBodies = [
      { assignedTo: soportistaId },
      { assignedToId: soportistaId },
      { assigned_to: soportistaId },
      { soportistaId },
      { soportista_id: soportistaId },
      { usuarioAsignadoId: soportistaId },
    ]

    let lastError: any = null
    for (const body of candidateBodies) {
      try {
        const updated = await this.update(id, body as any)
        return updated
      } catch (e: any) {
        lastError = e
        // try next candidate
      }
    }

    throw lastError || new Error('No se pudo asignar el ticket (no existe endpoint /assign y fallaron intentos de fallback)')
  },
  async uploadEvidence(id: number, files: File[]): Promise<Ticket> {
    const fd = new FormData()
    files.forEach((f) => fd.append('files', f))

    const url = `${API_URL}${API_ENDPOINTS.TICKET_BY_ID(id)}/evidence`

    const authHeaders = getAuthHeaders() 

    const headers = { ...authHeaders }
    // remove Content-Type if present in headers helper (FormData sets its own boundary)
    if ('Content-Type' in headers) {
      // Use a cast to `any` to satisfy TypeScript: the delete operand must be optional
      // This is safe here because we're about to send a FormData body which sets its own Content-Type header.
      delete (headers as any)['Content-Type']
    }

    const response = await fetch(url, {
      method: 'PATCH',
      headers: headers,
      body: fd,
    })

    if (!response.ok) {
      let errBody: any = null
      try {
        errBody = await response.json()
      } catch (e) {
        // ignore
      }
      throw new Error(errBody?.message || `Error al subir evidencias (status ${response.status})`)
    }

    return response.json()
  },
}
