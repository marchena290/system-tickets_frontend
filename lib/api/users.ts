import { API_URL, API_ENDPOINTS, getAuthHeaders } from "./config"

const CANDIDATE_USER_ENDPOINTS = [
  "/users",
  "/auth/users",
  "/users/all",
  "/admin/users",
  // common alternatives
  "/api/users",
  "/api/v1/users",
  "/v1/users",
  "/user",
  "/api/user",
  "/auth/user",
  "/users/me",
  "/api/users/all",
]

export const UsersService = {
  async getAll(): Promise<any[]> {
    let lastError: any = null

    for (const path of CANDIDATE_USER_ENDPOINTS) {
      try {
        const url = `${API_URL}${path}`
        const response = await fetch(url, {
          method: "GET",
          headers: getAuthHeaders(),
        })

        if (!response.ok) {
          let bodyText: string | null = null
          try {
            bodyText = await response.text()
          } catch (e) {
            // ignore
          }
          // Helpful logs for debugging: status + body (if any)
          // eslint-disable-next-line no-console
          console.warn(`[UsersService] ${url} returned ${response.status}`, bodyText)

          // if 404, try next candidate
          if (response.status === 404) {
            lastError = new Error(`404 ${url}`)
            continue
          }

          // if unauthorized/forbidden, surface immediate error (likely auth issue)
          if (response.status === 401 || response.status === 403) {
            throw new Error(`Auth error ${response.status} fetching users: ${bodyText || ""}`)
          }

          throw new Error(bodyText || `Error ${response.status} fetching users`)
        }

        const body = await response.json()

        // extract array from common wrappers
        let items: any[] = []
        if (Array.isArray(body)) items = body
        else if (Array.isArray(body.data)) items = body.data
        else if (Array.isArray(body.users)) items = body.users
        else if (Array.isArray(body.items)) items = body.items
        else if (body && typeof body === "object") {
          // sometimes API returns { users: {...} } or a single object
          const vals = Object.values(body).filter((v) => Array.isArray(v))
          if (vals.length > 0) items = vals[0] as any[]
        }

        // helper to map various shapes to a consistent user object
        const ROLE_ID_LABELS: Record<string, string> = {
          "1": "Colaborador",
          "2": "Soportista",
          "3": "Supervisor",
          "7": "Cliente",
        }

        const toTitle = (s: string) => {
          if (!s) return ""
          return s
            .toString()
            .toLowerCase()
            .split(" ")
            .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
            .join(" ")
        }

        const normalizeUser = (raw: any) => {
          if (!raw) return raw
          const id = raw.id ?? raw._id ?? raw.userId ?? raw.user_id ?? raw.idUsuario
          const email = raw.email ?? raw.correo ?? raw.mail ?? ""
          const nombreCompleto = raw.nombreCompleto ?? raw.name ?? raw.fullName ?? ""
          const cedula = raw.cedula ?? raw.dni ?? raw.document ?? null
          const departamento = raw.departamento ?? raw.department ?? ""
          const contacto = raw.contacto ?? raw.contact ?? raw.phone ?? ""

          let isActive: boolean = false
          if (typeof raw.isActive === "boolean") isActive = raw.isActive
          else if (typeof raw.active === "boolean") isActive = raw.active
          else {
            const statusStr = (raw.estado ?? raw.status ?? raw.active ?? "").toString().toLowerCase()
            isActive = statusStr.includes("act") || statusStr === "1" || statusStr === "true"
          }

          // resolve role
          let rol: any = null
          if (raw.rol && (raw.rol.nombre || raw.rol.name)) {
            rol = { nombre: toTitle(raw.rol.nombre ?? raw.rol.name) }
          } else if (raw.rolNombre || raw.rol_nombre) {
            rol = { nombre: toTitle(raw.rolNombre ?? raw.rol_nombre) }
          } else if (raw.rolId || raw.rol_id || raw.roleId || raw.role_id) {
            const rid = raw.rolId ?? raw.rol_id ?? raw.roleId ?? raw.role_id
            rol = { nombre: ROLE_ID_LABELS[String(rid)] ?? toTitle(String(rid)) }
          } else if (raw.role && typeof raw.role === "string") {
            rol = { nombre: toTitle(raw.role) }
          } else if (typeof raw.role === "number") {
            rol = { nombre: ROLE_ID_LABELS[String(raw.role)] ?? toTitle(String(raw.role)) }
          }

          return {
            ...raw,
            id,
            email,
            nombreCompleto,
            cedula,
            departamento,
            contacto,
            isActive,
            rol,
          }
        }

        const results = items.length > 0 ? items.map(normalizeUser) : Array.isArray(body) ? body.map(normalizeUser) : [normalizeUser(body)]
        return results
      } catch (err: any) {
        lastError = err
        // try next endpoint
      }
    }

    throw lastError || new Error("Error al obtener usuarios")
  },
  async delete(id: string | number): Promise<boolean> {
    try {
      const url = `${API_URL}/users/${id}`
      const res = await fetch(url, {
        method: "DELETE",
        headers: { ...getAuthHeaders(), "Content-Type": "application/json" },
      })
      if (!res.ok) {
        let errorMessage = `DELETE ${url} returned ${res.status}`
        
        if (res.status === 403) {
          try {
            const jsonBody = await res.json()
            const message = jsonBody.message || ""
            
            if (message.includes("mientras esté activo. Considere usar la desactivación lógica.")) {
              errorMessage = "No se puede eliminar un usuario activo. Por favor, utilice la opción de 'Desactivación lógica'."
            } else {
              errorMessage = message || errorMessage
            }
          } catch {
            // Si no se puede parsear JSON, usar el mensaje genérico
            const textBody = await res.text().catch(() => "")
            errorMessage = textBody || errorMessage
          }
        } else {
          const body = await res.text().catch(() => "")
          if (body) errorMessage += `: ${body}`
        }
        
        throw new Error(errorMessage)
      }
      return true
    } catch (err) {
      // eslint-disable-next-line no-console
      console.error("[UsersService] delete error", err)
      throw err
    }
  },

  async getById(id: string | number): Promise<any | null> {
    try {
      const url = `${API_URL}/users/${id}`
      const res = await fetch(url, {
        method: "GET",
        headers: getAuthHeaders(),
      })
      if (!res.ok) {
        if (res.status === 404) return null
        const txt = await res.text().catch(() => null)
        throw new Error(`GET ${url} returned ${res.status}: ${txt || ""}`)
      }
      const body = await res.json()
      return body
    } catch (err) {
      // eslint-disable-next-line no-console
      console.error("[UsersService] getById error", err)
      throw err
    }
  },

  async update(id: string | number, data: any): Promise<any> {
    try {
      const url = `${API_URL}/users/${id}`
      const res = await fetch(url, {
        method: "PATCH",
        headers: { ...getAuthHeaders(), "Content-Type": "application/json" },
        body: JSON.stringify(data),
      })
      if (!res.ok) {
        const txt = await res.text().catch(() => null)
        throw new Error(`PATCH ${url} returned ${res.status}: ${txt || ""}`)
      }
      return await res.json()
    } catch (err) {
      // eslint-disable-next-line no-console
      console.error("[UsersService] update error", err)
      throw err
    }
  },

  async deactivateUserApiCall(userId: number): Promise<any> {
    try {
      const url = `${API_URL}/users/${userId}/deactivate`
      const res = await fetch(url, {
        method: "PATCH",
        headers: { ...getAuthHeaders(), "Content-Type": "application/json" },
      })
      
      if (!res.ok) {
        let errorMessage = `PATCH ${url} returned ${res.status}`
        
        try {
          const jsonBody = await res.json()
          const message = jsonBody.message || ""
          
          if (message === "No puedes desactivarte a ti mismo") {
            errorMessage = "Error de seguridad: No puedes desactivar tu propia cuenta."
          } else {
            errorMessage = message || errorMessage
          }
        } catch {
          // Si no se puede parsear JSON, usar el mensaje genérico
          const textBody = await res.text().catch(() => "")
          errorMessage = textBody || errorMessage
        }
        
        throw new Error(errorMessage)
      }
      
      return await res.json()
    } catch (err) {
      // eslint-disable-next-line no-console
      console.error("[UsersService] deactivateUserApiCall error", err)
      throw err
    }
  },

  async reactivateUserApiCall(userId: number): Promise<any> {
    try {
      const url = `${API_URL}/users/${userId}/reactivate`
      const res = await fetch(url, {
        method: "PATCH",
        headers: { ...getAuthHeaders(), "Content-Type": "application/json" },
      })
      
      if (!res.ok) {
        let errorMessage = `PATCH ${url} returned ${res.status}`
        
        try {
          const jsonBody = await res.json()
          const message = jsonBody.message || ""
          errorMessage = message || errorMessage
        } catch {
          // Si no se puede parsear JSON, usar el mensaje genérico
          const textBody = await res.text().catch(() => "")
          errorMessage = textBody || errorMessage
        }
        
        throw new Error(errorMessage)
      }
      
      return await res.json()
    } catch (err) {
      // eslint-disable-next-line no-console
      console.error("[UsersService] reactivateUserApiCall error", err)
      throw err
    }
  },

  async createUserApiCall(userData: any): Promise<any> {
    try {
      const url = `${API_URL}/users`
      const res = await fetch(url, {
        method: "POST",
        headers: { ...getAuthHeaders(), "Content-Type": "application/json" },
        body: JSON.stringify(userData),
      })
      
      if (!res.ok) {
        let errorMessage = `POST ${url} returned ${res.status}`
        
        try {
          const jsonBody = await res.json()
          const message = jsonBody.message || ""
          
          // Manejar errores comunes
          if (Array.isArray(message)) {
            errorMessage = message.join(", ")
          } else {
            errorMessage = message || errorMessage
          }
        } catch {
          // Si no se puede parsear JSON, usar el mensaje genérico
          const textBody = await res.text().catch(() => "")
          errorMessage = textBody || errorMessage
        }
        
        throw new Error(errorMessage)
      }
      
      return await res.json()
    } catch (err) {
      // eslint-disable-next-line no-console
      console.error("[UsersService] createUserApiCall error", err)
      throw err
    }
  },
}
