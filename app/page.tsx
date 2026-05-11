"use client"

import type React from "react"
import { useState } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Headset, Loader2 } from "lucide-react"
import { AuthService } from "@/lib/api/auth"
import { useToast } from "@/hooks/use-toast"

export default function LoginPage() {
  const router = useRouter()
  const { toast } = useToast()
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [isLoading, setIsLoading] = useState(false)

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsLoading(true)

    try {
      const result = await AuthService.login({ email, password })

      toast({
        title: "Inicio de sesión exitoso",
        description: "Redirigiendo...",
      })

      // Redirección condicional según el rol del usuario
      // Se acepta tanto `rol.name` como `rol.nombre` según el backend
      const roleName = (result?.user?.rol?.name || result?.user?.rol?.nombre || "").toString().toUpperCase()

      if (roleName === "CLIENTE") {
        // Clientes van a su lista de tickets (ruta para clientes)
        router.push("/tickets")
      } else {
        // Supervisores, soportistas y colaboradores van al dashboard
        router.push("/dashboard")
      }
    } catch (error) {
      console.error("[v0] Login error:", error)
      toast({
        title: "Error al iniciar sesión",
        description: error instanceof Error ? error.message : "Credenciales inválidas",
        variant: "destructive",
      })
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="space-y-4 text-center">
          <div className="flex justify-center">
            <div className="h-16 w-16 rounded-full bg-primary/10 flex items-center justify-center">
              <Headset className="h-8 w-8 text-primary" />
            </div>
          </div>
          <div>
            <CardTitle className="text-2xl">Sistema de Tickets</CardTitle>
            <CardDescription>Soporte Técnico TI - Costa Rica</CardDescription>
          </div>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleLogin} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="email">Correo Electrónico</Label>
              <Input
                id="email"
                type="email"
                placeholder="usuario@empresa.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                disabled={isLoading}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">Contraseña</Label>
              <Input
                id="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                disabled={isLoading}
              />
            </div>
            <Button type="submit" className="w-full" disabled={isLoading}>
              {isLoading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Iniciando sesión...
                </>
              ) : (
                "Iniciar Sesión"
              )}
            </Button>
            <div className="text-xs text-muted-foreground text-center space-y-1">
              <p className="font-semibold">Usuarios de prueba:</p>
              <p>juan.perez@empresa.com / 123456 (Colaborador)</p>
              <p>carlos.lopez@empresa.com / 123456 (Soportista)</p>
              <p>supervisor@empresa.com / 123456 (Supervisor)</p>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
