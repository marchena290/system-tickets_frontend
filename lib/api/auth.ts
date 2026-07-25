import { API_URL, API_ENDPOINTS } from "./config"
import type { LoginDto, RegisterDto, LoginResponse, User } from "@/types/api"
import { extractRoleName, normalizeRole } from "@/lib/security"

export const AuthService = {
  async login(data: LoginDto): Promise<LoginResponse> {
    let response: Response

    // (no-op) removed development-only debug log

    try {
      response = await fetch(`${API_URL}${API_ENDPOINTS.LOGIN}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(data),
      })
    } catch (err) {
      console.error("[AuthService] Network error on login:", err)
      throw new Error(
        "No se pudo conectar al servidor API. Verifica 'NEXT_PUBLIC_API_URL' y que el backend esté corriendo."
      )
    }

    if (!response.ok) {
      let error
      try {
        error = await response.json()
      } catch (e) {
        throw new Error("Error al iniciar sesión (respuesta inesperada del servidor)")
      }

      throw new Error(error.message || "Error al iniciar sesión")
    }

    const result = await response.json()

    // Guardar token y usuario en localStorage con defensiva en caso que la API
    // no incluya la propiedad `rol` o `nombre` por alguna razón.
    try {
      localStorage.setItem("access_token", result.access_token)
      localStorage.setItem("user", JSON.stringify(result.user))

      const roleName = extractRoleName(result?.user) || extractRoleName(result?.access_token)

      if (roleName) {
        localStorage.setItem("userRole", normalizeRole(roleName))
      } else {
        // fallback para evitar errores en el cliente
        localStorage.removeItem("userRole")
      }

      if (result?.user?.nombreCompleto) {
        localStorage.setItem("userName", result.user.nombreCompleto)
      } else {
        localStorage.removeItem("userName")
      }
    } catch (e) {
      console.warn("[AuthService] No se pudo acceder a localStorage:", e)
    }

    return result
  },

  async register(data: RegisterDto): Promise<User> {
    let response: Response

    try {
      response = await fetch(`${API_URL}${API_ENDPOINTS.REGISTER}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(data),
      })
    } catch (err) {
      console.error("[AuthService] Network error on register:", err)
      throw new Error(
        "No se pudo conectar al servidor API. Verifica 'NEXT_PUBLIC_API_URL' y que el backend esté corriendo."
      )
    }

    if (!response.ok) {
      let error
      try {
        error = await response.json()
      } catch (e) {
        throw new Error("Error al registrar usuario (respuesta inesperada del servidor)")
      }

      throw new Error(error.message || "Error al registrar usuario")
    }

    return response.json()
  },

  logout(): void {
    localStorage.removeItem("access_token")
    localStorage.removeItem("user")
    localStorage.removeItem("userRole")
    localStorage.removeItem("userName")
  },

  getCurrentUser(): User | null {
    const userStr = localStorage.getItem("user")
    return userStr ? JSON.parse(userStr) : null
  },

  getToken(): string | null {
    return localStorage.getItem("access_token")
  },

  isAuthenticated(): boolean {
    return !!this.getToken()
  },
}
