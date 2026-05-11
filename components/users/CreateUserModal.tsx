"use client"

import { useState } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { UsersService } from "@/lib/api/users"

interface CreateUserModalProps {
  isOpen: boolean
  onClose: () => void
  onUserCreated: (newUser: any) => void
}

export default function CreateUserModal({ isOpen, onClose, onUserCreated }: CreateUserModalProps) {
  const [isLoading, setIsLoading] = useState(false)
  const [formData, setFormData] = useState({
    email: "",
    password: "",
    nombreCompleto: "",
    cedula: "",
    departamento: "",
    contacto: "",
    rol: "COLABORADOR",
  })
  const [error, setError] = useState<string | null>(null)

  const handleChange = (field: string, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }))
    setError(null)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)

    // Validaciones básicas
    if (!formData.email || !formData.password || !formData.nombreCompleto) {
      setError("Email, contraseña y nombre completo son obligatorios")
      return
    }

    setIsLoading(true)
    try {
      // Establecer valores por defecto para campos opcionales vacíos
      const userData = {
        ...formData,
        cedula: formData.cedula.trim() || "N/A",
        departamento: formData.departamento.trim() || "N/A",
        contacto: formData.contacto.trim() || "N/A",
      }
      const newUser = await UsersService.createUserApiCall(userData)
      onUserCreated(newUser)
      // Resetear formulario
      setFormData({
        email: "",
        password: "",
        nombreCompleto: "",
        cedula: "",
        departamento: "",
        contacto: "",
        rol: "COLABORADOR",
      })
      onClose()
    } catch (err: any) {
      console.error("Error creando usuario:", err)
      setError(err.message || "No se pudo crear el usuario")
    } finally {
      setIsLoading(false)
    }
  }

  const handleCancel = () => {
    setFormData({
      email: "",
      password: "",
      nombreCompleto: "",
      cedula: "",
      departamento: "",
      contacto: "",
      rol: "COLABORADOR",
    })
    setError(null)
    onClose()
  }

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-md max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Crear Nuevo Usuario</DialogTitle>
          <DialogDescription>Completa los datos del nuevo usuario del sistema</DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="email">Email *</Label>
            <Input
              id="email"
              type="email"
              placeholder="usuario@ejemplo.com"
              value={formData.email}
              onChange={(e) => handleChange("email", e.target.value)}
              required
              disabled={isLoading}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="password">Contraseña *</Label>
            <Input
              id="password"
              type="password"
              placeholder="••••••••"
              value={formData.password}
              onChange={(e) => handleChange("password", e.target.value)}
              required
              disabled={isLoading}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="nombreCompleto">Nombre Completo *</Label>
            <Input
              id="nombreCompleto"
              type="text"
              placeholder="Juan Pérez"
              value={formData.nombreCompleto}
              onChange={(e) => handleChange("nombreCompleto", e.target.value)}
              required
              disabled={isLoading}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="cedula">Cédula</Label>
            <Input
              id="cedula"
              type="text"
              placeholder="123456789"
              value={formData.cedula}
              onChange={(e) => handleChange("cedula", e.target.value)}
              disabled={isLoading}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="departamento">Departamento</Label>
            <Input
              id="departamento"
              type="text"
              placeholder="TI"
              value={formData.departamento}
              onChange={(e) => handleChange("departamento", e.target.value)}
              disabled={isLoading}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="contacto">Contacto</Label>
            <Input
              id="contacto"
              type="text"
              placeholder="8888-8888"
              value={formData.contacto}
              onChange={(e) => handleChange("contacto", e.target.value)}
              disabled={isLoading}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="rol">Rol *</Label>
            <Select value={formData.rol} onValueChange={(value) => handleChange("rol", value)} disabled={isLoading}>
              <SelectTrigger>
                <SelectValue placeholder="Seleccionar rol" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="COLABORADOR">Colaborador</SelectItem>
                <SelectItem value="SOPORTISTA">Soportista</SelectItem>
                <SelectItem value="SUPERVISOR">Supervisor</SelectItem>
                <SelectItem value="CLIENTE">Cliente</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {error && (
            <div className="rounded-md bg-red-50 p-3 text-sm text-red-800 dark:bg-red-900/20 dark:text-red-300">
              {error}
            </div>
          )}

          <DialogFooter>
            <div className="flex gap-2 w-full">
              <Button type="button" variant="ghost" onClick={handleCancel} disabled={isLoading} className="flex-1">
                Cancelar
              </Button>
              <Button type="submit" disabled={isLoading} className="flex-1">
                {isLoading ? "Creando..." : "Crear Usuario"}
              </Button>
            </div>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
