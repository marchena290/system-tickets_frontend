"use client"

import type React from "react"

import { useState, useRef, useEffect } from "react"
import { useRouter } from "next/navigation"
import DashboardLayout from "@/components/layout/dashboard-layout"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Upload, ArrowLeft } from "lucide-react"
import { TicketsService } from "@/lib/api/tickets"
import type { CreateTicketDto, TipoTicket, CategoriaTicket } from '@/types/api'
import { useToast } from "@/hooks/use-toast"

export default function NewTicketPage() {
  const router = useRouter()
  const [formData, setFormData] = useState({
    title: "",
    name: "",
    cedula: "",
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
      const userStr = localStorage.getItem("user")
      if (userStr) {
        const u = JSON.parse(userStr)
        const roleName = (u?.rol?.name || u?.rol?.nombre || u?.role || "").toString().toUpperCase()
        setUserRoleName(roleName || null)
      }
    } catch (e) {
      // ignore parsing errors
    }
  }, [])

  const fileInputRef = useRef<HTMLInputElement | null>(null)
  const [selectedFiles, setSelectedFiles] = useState<File[]>([])
  const [isExternalRequester, setIsExternalRequester] = useState(false)

  const MAX_FILE_SIZE = 10 * 1024 * 1024 // 10MB
  const allowedTypes = ["image/png", "image/jpeg", "image/jpg"]

  const handleFilesSelection = (files: FileList | null) => {
    if (!files) return
    const arr = Array.from(files)
    const valid: File[] = []
    for (const f of arr) {
      if (!allowedTypes.includes(f.type)) {
        toast({ title: 'Formato no soportado', description: `${f.name} no es PNG/JPG`, variant: 'destructive' })
        continue
      }
      if (f.size > MAX_FILE_SIZE) {
        toast({ title: 'Archivo demasiado grande', description: `${f.name} excede 10MB`, variant: 'destructive' })
        continue
      }
      valid.push(f)
    }
    setSelectedFiles(valid)
  }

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

    // If creating for external requester, ensure name and email provided
    if (isExternalRequester) {
      if (!formData.name || !formData.email) {
        toast({ title: 'Datos de Solicitante Requeridos', description: 'El nombre y correo electrónico del cliente externo son obligatorios.', variant: 'destructive' })
        return
      }
    }

    // Build base payload
    const finalPayload: any = {
      title: formData.title.trim(),
      description: formData.description,
      type: (formData.type as unknown as TipoTicket),
      category: (formData.categoria as unknown as CategoriaTicket),
      evidenceUrl: selectedFiles.length > 0 ? selectedFiles.map((f) => f.name) : undefined,
    }

    // Include requester nested object only when external requester toggle is active
    if (isExternalRequester) {
      finalPayload.requester = {
        name: formData.name,
        email: formData.email,
        cedula: formData.cedula,
        department: formData.department 
      }
    }

    // DEBUG: expose finalPayload and selected files for easy inspection in DevTools
    try {
      // eslint-disable-next-line no-console
      console.log('DEBUG: ticket finalPayload (before send):', finalPayload)
      // expose to window so you can inspect after submit in DevTools: window.__LAST_TICKET_PAYLOAD
      // @ts-ignore
      if (typeof window !== 'undefined') window.__LAST_TICKET_PAYLOAD = { finalPayload, selectedFiles }
    } catch (err) {
      // ignore debug failures
    }

    try {
      const created = await TicketsService.create(finalPayload)
      // if there are files selected, upload them in a second request
      if (created && selectedFiles.length > 0) {
        try {
          await TicketsService.uploadEvidence(Number(created.id), selectedFiles)
          toast({ title: "Ticket creado", description: "Ticket creado exitosamente. Evidencia subida." })
          // clear files
          setSelectedFiles([])
        } catch (err: any) {
          console.error('Error subiendo evidencias:', err)
          toast({ title: 'Ticket creado pero fallo en evidencias', description: err?.message || 'No se pudieron subir las evidencias', variant: 'destructive' })
        }
      } else {
        toast({ title: "Ticket creado", description: "Ticket creado exitosamente" })
      }

      router.push("/tickets")
    } catch (err: any) {
      // eslint-disable-next-line no-console
      console.error("Error creating ticket:", err)
      toast({ title: "Error", description: err?.message || "Error al crear ticket", variant: "destructive" })
    }
  }

  return (
    <DashboardLayout>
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
              <div className="space-y-6">
                <div className="flex items-center space-x-2 pt-2 pb-4">
                  <input
                    id="isExternal"
                    type="checkbox"
                    checked={isExternalRequester}
                    onChange={() => setIsExternalRequester(!isExternalRequester)}
                    className="h-4 w-4 rounded border-gray-300 text-primary focus:ring-primary"
                  />
                  <Label htmlFor="isExternal" className="text-sm font-medium leading-none">
                    El solicitante del ticket es un <strong>Cliente Externo / Tercero</strong>
                  </Label>
                </div>
                {isExternalRequester && (
                  <Card className="border-l-4 border-yellow-500 bg-yellow-50/50 dark:bg-zinc-800/50">
                    <CardContent className="pt-4 space-y-4">
                      <CardDescription className="mb-2 font-semibold text-yellow-700 dark:text-yellow-300">
                        ⚠️ Al marcar esta opción, se creará una cuenta de usuario para este cliente externo si no existe.
                      </CardDescription>
                      <div className="grid gap-4 md:grid-cols-2">
                        <div className="space-y-2">
                          <Label htmlFor="name">Nombre Completo del Solicitante *</Label>
                          <Input
                            id="name"
                            value={formData.name}
                            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                            required={isExternalRequester}
                            placeholder="Nombre del cliente o tercero"
                          />
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="cedula">Cédula / ID</Label>
                          <Input
                            id="cedula"
                            value={formData.cedula}
                            onChange={(e) => setFormData({ ...formData, cedula: e.target.value })}
                            required={isExternalRequester}
                          />
                        </div>
                      </div>
                      <div className="grid gap-4 md:grid-cols-2">
                        <div className="space-y-2">
                          <Label htmlFor="department">Departamento</Label>
                          <Input
                            id="department"
                            value={formData.department}
                            onChange={(e) => setFormData({ ...formData, department: e.target.value })}
                            required={isExternalRequester}
                          />
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="email">Correo Electrónico del Solicitante *</Label>
                          <Input
                            id="email"
                            type="email"
                            value={formData.email}
                            onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                            required={isExternalRequester}
                            placeholder="Correo para notificación y credenciales"
                          />
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                )}
              </div>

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

              <div className="space-y-2">
                <Label htmlFor="evidence">Evidencia (Imagen)</Label>
                  <div
                    className="border-2 border-dashed rounded-lg p-3 text-center hover:border-primary/50 transition-colors cursor-pointer"
                    onClick={() => fileInputRef.current?.click()}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={(e) => {
                      e.preventDefault()
                      handleFilesSelection(e.dataTransfer.files)
                    }}
                  >
                    <Upload className="h-8 w-8 mx-auto mb-2 text-muted-foreground" />
                    <p className="text-sm text-muted-foreground">Haz clic para subir una imagen o arrástrala aquí</p>
                    <p className="text-xs text-muted-foreground mt-1">PNG, JPG hasta 10MB</p>
                    <Input
                      id="evidence"
                      ref={fileInputRef}
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => handleFilesSelection(e.target.files)}
                    />
                    {selectedFiles.length > 0 && (
                      <div className="mt-2 text-sm text-muted-foreground">{selectedFiles.map(f => f.name).join(', ')}</div>
                    )}
                  </div>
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
