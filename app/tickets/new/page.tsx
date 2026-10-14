"use client"

import type React from "react"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import DashboardLayout from "@/components/layout/dashboard-layout"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { TicketsService } from "@/lib/api/tickets"
import type { CreateTicketDto, TipoTicket, CategoriaTicket } from '@/types/api'
import { useToast } from "@/hooks/use-toast"
import { readStoredUser, sanitizeTextInput } from "@/lib/security"

export default function NewTicketPage() {
  const router = useRouter()
  const [formData, setFormData] = useState({
    title: "",
    department: "",
    email: "",
    type: "",
    categoria: "",
    description: "",
  })

  const { toast } = useToast()

  const [userRoleName, setUserRoleName] = useState<string | null>(null)

  useEffect(() => {
    try {
      const u = readStoredUser<{
        id?: number
        userId?: number
        rol?: { name?: string; nombre?: string }
        role?: string
      }>()
      if (u) {
        const roleName = (u?.rol?.name || u?.rol?.nombre || u?.role || "").toString().toUpperCase()
        setUserRoleName(roleName || null)
      }
    } catch (e) {
      // ignore parsing errors
    }
  }, [])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    // Basic validations
    if (!formData.title || formData.title.trim() === '') {
      toast({ title: 'Asunto requerido', description: 'Ingresa el Asunto/Título del ticket.', variant: 'destructive' })
      return
    }

    if (!formData.type || formData.type.toString().trim() === '') {
      toast({ title: 'Tipo requerido', description: 'Selecciona el tipo de soporte antes de enviar.', variant: 'destructive' })
      return
    }

    const finalPayload: CreateTicketDto = {
      title: sanitizeTextInput(formData.title),
      description: sanitizeTextInput(formData.description, { preserveNewlines: true }),
      type: formData.type as TipoTicket,
      category: formData.categoria as CategoriaTicket,
    }

    try {
      await TicketsService.create(finalPayload)
      toast({ title: "Ticket creado", description: "Ticket creado exitosamente" })
      router.push("/tickets")
    } catch (err: any) {
      // eslint-disable-next-line no-console
      console.error("Error creating ticket:", err)
      toast({ title: "Error", description: err?.message || "Error al crear ticket", variant: "destructive" })
    }
  }

  return (
    <DashboardLayout requiredRoles={["usuario", "colaborador", "soportista", "supervisor"]}>
      <div className="mx-auto w-full max-w-2xl px-4 pt-4 pb-4 space-y-4 min-h-[calc(100vh-6rem)]">
        <div className="text-center">
          <h1 className="text-3xl font-bold">Crear Nuevo Ticket</h1>
          <p className="text-muted-foreground">Completa el formulario para registrar tu solicitud de soporte</p>
        </div>

        <Card className="w-full">
          <CardHeader>
            <CardTitle>Información del Ticket</CardTitle>
            <CardDescription>Proporciona todos los detalles necesarios para que podamos ayudarte</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="space-y-2">
                <Label htmlFor="title">Asunto del Ticket / Título *</Label>
                <Input
                  id="title"
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  placeholder="Ej: Problema con la conexión WiFi en la oficina"
                  required
                />
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="department">Departamento *</Label>
                  <Input
                    id="department"
                    value={formData.department}
                    onChange={(e) => setFormData({ ...formData, department: e.target.value })}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="email">Correo Electrónico *</Label>
                  <Input
                    id="email"
                    type="email"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    required
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="type">Tipo de Soporte *</Label>
                <Select value={formData.type} onValueChange={(value) => setFormData({ ...formData, type: value })}>
                  <SelectTrigger>
                    <SelectValue placeholder="Selecciona el tipo de soporte" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="REDES">Redes</SelectItem>
                    <SelectItem value="SOFTWARE">Software</SelectItem>
                    <SelectItem value="HARDWARE">Hardware</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="categoria">Nivel de Prioridad *</Label>
                <Select
                  value={formData.categoria}
                  onValueChange={(value) => setFormData({ ...formData, categoria: value })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Selecciona el nivel de prioridad" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="BAJA">Baja</SelectItem>
                    <SelectItem value="MEDIA">Media</SelectItem>
                    <SelectItem value="ALTA">Alta</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="description">Descripción del Problema *</Label>
                <Textarea
                  id="description"
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  rows={3}
                  placeholder="Describe detalladamente el problema que estás experimentando..."
                  required
                />
              </div>

              <div className="flex gap-4">
                {userRoleName !== "SOPORTISTA" && (
                  <Button type="submit" className="flex-1">
                    Crear Ticket
                  </Button>
                )}
                <Button type="button" variant="outline" onClick={() => router.back()}>
                  Cancelar
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  )
}
