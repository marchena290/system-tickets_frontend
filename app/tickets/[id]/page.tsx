"use client"

import { useState, useEffect, useRef } from "react"
import { useRouter, useParams } from "next/navigation"
import DashboardLayout from "@/components/layout/dashboard-layout"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogDescription, DialogTrigger } from "@/components/ui/dialog"
import { Badge } from "@/components/ui/badge"
import { Textarea } from "@/components/ui/textarea"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { ArrowLeft, Clock, User, Calendar, MessageSquare } from "lucide-react"
import { TicketsService } from "@/lib/api/tickets"
import { TrackingService } from "@/lib/api/tracking"
import { API_URL, getAuthHeaders } from "@/lib/api/config"
import { useToast } from "@/hooks/use-toast"
import { useDashboardRefresher } from "@/context/DashboardContext"
import { sanitizeTextInput } from "@/lib/security"

export default function TicketDetailPage() {
  const router = useRouter()
  const params = useParams()
  const [userRole, setUserRole] = useState<string>("")
  const [newComment, setNewComment] = useState<string>("")
  const [ticketStatus, setTicketStatus] = useState<string>("")
  const [ticketPriority, setTicketPriority] = useState<string>("")

  const [ticket, setTicket] = useState<any | null>(null)
  const [comments, setComments] = useState<any[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [soportistas, setSoportistas] = useState<any[]>([])
  const [selectedSoportista, setSelectedSoportista] = useState<number | null>(null)
  const [selectedFiles, setSelectedFiles] = useState<File[]>([])
  const [previews, setPreviews] = useState<string[]>([])
  const [evidenceUrls, setEvidenceUrls] = useState<string[]>([])
  const [uploading, setUploading] = useState(false)
  const { toast } = useToast()
  const { refetchDashboardData } = useDashboardRefresher()
  const [currentUserId, setCurrentUserId] = useState<number | null>(null)
  const [selectedImage, setSelectedImage] = useState<string | null>(null)
  const [isImageModalOpen, setIsImageModalOpen] = useState(false)

  const fileInputRef = useRef<HTMLInputElement | null>(null)
  
  const MAX_FILE_SIZE = 5 * 1024 * 1024 // 5MB (match UI text)

  function handleFilesSelection(files: File[]) {
    // filter and validate files
    const allowedTypes = ['image/png', 'image/jpeg', 'image/jpg', 'image/gif']
    const valid: File[] = []
    for (const f of files) {
      if (!allowedTypes.includes(f.type)) {
        toast({ title: 'Formato no soportado', description: `${f.name} no es PNG/JPG`, variant: 'destructive' })
        continue
      }
      if (f.size > MAX_FILE_SIZE) {
        toast({ title: 'Archivo demasiado grande', description: `${f.name} excede 5MB`, variant: 'destructive' })
        continue
      }
      valid.push(f)
    }
    if (valid.length === 0) return
    setSelectedFiles(valid)
    const urls = valid.map((f) => URL.createObjectURL(f))
    setPreviews(urls)
  }

  const [confirmOpen, setConfirmOpen] = useState(false)
  const [deleting, setDeleting] = useState(false)

  const ticketId = params.id

  

  useEffect(() => {
    const fetch = async () => {
      if (!ticketId) return
      setIsLoading(true)
      try {
        const data = await TicketsService.getById(Number(ticketId))
        setTicket(data)

        // Try to resolve evidence URLs (handle relative paths and protected resources)
        try {
          const resolved = await resolveEvidenceUrls(data)
          setEvidenceUrls(resolved)
        } catch (e) {
          // ignore evidence resolution errors
          console.warn('Error resolviendo evidencias:', e)
        }

        // try to load trackings
        try {
          const trs = await TrackingService.getByTicket(Number(ticketId))
          setComments(trs || [])
        } catch (e) {
          console.warn("No se pudieron cargar los seguimientos:", e)
          // Fallback: intentar obtener del ticket directamente
          const fallbackComments = data.trackings || data.seguimientos || data.comments || []
          setComments(fallbackComments)
        }

        // load soportistas for supervisors/admins
        try {
          const rawRole = localStorage.getItem("userRole") || ''
          const role = rawRole.toString().toLowerCase()
          if (role === "supervisor" || role === "admin") {
            const users = await (await import('@/lib/api/users')).UsersService.getAll()
            const soporte = users.filter((u: any) => {
              const r = (u.rol?.nombre || '').toString().toLowerCase()
              return r.includes('soport') || r.includes('soportista') || r.includes('support')
            })
            setSoportistas(soporte)
          }
        } catch (e) {
          // ignore list load errors
        }
      } catch (e) {
        console.error("Error cargando ticket:", e)
        toast({ title: "Error", description: "No se pudo cargar el ticket", variant: "destructive" })
      } finally {
        setIsLoading(false)
      }
    }

    fetch()
  }, [ticketId, toast])

  useEffect(() => {
    const rawRole = localStorage.getItem("userRole")
    if (!rawRole) {
      router.push("/")
    } else {
      const normalized = rawRole.toString().toLowerCase()
      setUserRole(normalized)
      if (ticket) {
        setTicketStatus(mapBackendStatusToLabel(ticket.status || ticket.estado))
        setTicketPriority(formatPriority(ticket.priority || ticket.categoria || ticket.category))
      }
    }
    // load current user id for permission checks (client-only)
    try {
      const raw = localStorage.getItem('user') || ''
      const u = raw ? JSON.parse(raw) : null
      setCurrentUserId(u?.id ?? null)
    } catch (e) {
      setCurrentUserId(null)
    }
  }, [router, ticket])

  const handleImageClick = (imageUrl: string) => {
    setSelectedImage(imageUrl)
    setIsImageModalOpen(true)
  }

  // cleanup object URLs when previews change/unmount
  useEffect(() => {
    return () => {
      previews.forEach((u) => {
        try {
          URL.revokeObjectURL(u)
        } catch (e) {
          // ignore
        }
      })
    }
  }, [previews])

  // cleanup object URLs created for evidence previews
  useEffect(() => {
    return () => {
      evidenceUrls.forEach((u) => {
        try {
          // only revoke blob/object URLs
          if (u?.startsWith('blob:')) URL.revokeObjectURL(u)
        } catch (e) {
          // ignore
        }
      })
    }
  }, [evidenceUrls])

  async function resolveEvidenceUrls(ticketObj: any): Promise<string[]> {
    const candidates = [
      ticketObj.evidenciaUrl,
      ticketObj.evidencias,
      ticketObj.evidence,
      ticketObj.attachments,
      ticketObj.images,
    ]

    const results: string[] = []

    // utility to convert a single entry to an accessible URL
    async function resolveSingle(u: string): Promise<string> {
      if (!u) return ''
      if (/^https?:\/\//i.test(u)) return u
      // absolute path on backend (starts with /)
      if (u.startsWith('/')) return `${API_URL}${u}`

      // otherwise, assume relative path and attempt to fetch with auth
      const resolved = u.startsWith('http') ? u : `${API_URL}/${u}`.replace(/([^:]\/+)\/+/, '$1')
      try {
        const headers = { ...getAuthHeaders() }
        if (headers['Content-Type']) {
          // TypeScript complains if we `delete` a non-optional property.
          // Cast to `any` so we can remove the header at runtime.
          delete (headers as any)['Content-Type']
        }
        const resp = await fetch(resolved, { headers })
        if (resp.ok) {
          const blob = await resp.blob()
          return URL.createObjectURL(blob)
        }
        // fallback to returning the resolved URL (may 401/403)
        return resolved
      } catch (e) {
        return resolved
      }
    }

    for (const raw of candidates) {
      if (!raw) continue
      if (typeof raw === 'string') {
        try {
          const parsed = JSON.parse(raw)
          if (Array.isArray(parsed)) {
            for (const p of parsed) {
              const r = await resolveSingle(p)
              if (r) results.push(r)
            }
            return results
          }
          if (typeof parsed === 'string') {
            const r = await resolveSingle(parsed)
            if (r) return [r]
          }
        } catch (e) {
          const r = await resolveSingle(raw)
          if (r) return [r]
        }
      }

      if (Array.isArray(raw)) {
        for (const u of raw) {
          const r = await resolveSingle(u)
          if (r) results.push(r)
        }
        return results
      }
    }

    // fallback: check ticket.evidenceUrl single
    if (ticketObj.evidenceUrl && typeof ticketObj.evidenceUrl === 'string') {
      const r = await resolveSingle(ticketObj.evidenceUrl)
      if (r) return [r]
    }

    return []
  }

  function proxiedImageUrl(u: string) {
    if (!u) return u
    try {
      // Always proxy so the browser requests the image from our Next server
      return `/api/image?url=${encodeURIComponent(u)}`
    } catch (e) {
      return u
    }
  }


  function mapBackendStatusToLabel(s: string) {
    const val = (s || "").toString().toUpperCase()
    switch (val) {
      case "ABIERTO":
        return "Abierto"
      case "EN_REVISION":
        return "En revisión"
      case "EN_PROGRESO":
        return "En proceso"
      case "FINALIZADO":
        return "Finalizado"
      default:
        return s || ""
    }
  }

  const mapLabelToBackendStatus = (label: string) => {
    const val = (label || "").toString().toLowerCase()
    if (val.includes("abierto")) return "ABIERTO"
    if (val.includes("revisión") || val.includes("revision")) return "EN_REVISION"
    if (val.includes("proceso")) return "EN_PROGRESO"
    if (val.includes("final")) return "FINALIZADO"
    return label || undefined
  }

  const mapLabelToBackendPriority = (label: string) => {
    const val = (label || "").toString().toLowerCase()
    if (val.includes("alta")) return "ALTA"
    if (val.includes("media")) return "MEDIA"
    if (val.includes("baja")) return "BAJA"
    return label || undefined
  }

  const formatDate = (d: any) => {
    if (!d) return ""
    try {
      const dt = new Date(d)
      // Use explicit locale so server and client render the same human-readable date
      return dt.toLocaleString("es-ES")
    } catch (e) {
      return String(d)
    }
  }

  const handleAddComment = async () => {
    if (!newComment || !ticket) return
    try {
      setIsLoading(true)
      const cleanComment = sanitizeTextInput(newComment, { preserveNewlines: true })
      const estadoEnviar = mapLabelToBackendStatus(ticketStatus || ticket.status || ticket.estado || "") || (ticket.status || ticket.estado || "")
      const payload = {
        ticketId: Number(ticketId),
        // Backend expects English keys for tracking in this deployment: description and newStatus
        description: cleanComment,
        newStatus: estadoEnviar,
      }
      // Nota: Forzamos las claves `description` y `newStatus` para
      // coincidir con la implementación final del TrackingService en el backend.
      // Se castea a `any` temporalmente para evitar el error de tipos local
      // y enviar exactamente la forma que el backend espera.
      const created = await TrackingService.create(payload as any)
      let refreshedList = null
      try {
        refreshedList = await TrackingService.getByTicket(Number(ticketId))
        
      } catch (e) {
        // ignore fetch errors, we'll fallback to created
      }

      if (refreshedList && refreshedList.length > 0) {
        setComments(refreshedList)
      } else if (created) {
        setComments((c) => [created, ...c])
      }

      setNewComment("")
      toast({ title: "Comentario agregado", description: "El comentario se guardó correctamente." })
    } catch (e: any) {
      console.error("Error creando comentario:", e)
      toast({ title: "Error", description: e.message || "No se pudo agregar el comentario", variant: "destructive" })
    } finally {
      setIsLoading(false)
    }
  }

  const handleUpdateTicket = async () => {
    if (!ticket) return
    try {
      setIsLoading(true)
      const data: any = {}
      if (ticketStatus) {
        data.estado = mapLabelToBackendStatus(ticketStatus)
        // some backends expect english keys
        data.status = data.estado
      }
      if (ticketPriority) {
        data.categoria = mapLabelToBackendPriority(ticketPriority)
        // send both spanish and english keys to be safe
        data.category = data.categoria
      }


      const updated = await TicketsService.update(Number(ticketId), data)
      setTicket(updated)
      toast({ title: "Ticket actualizado", description: "Los cambios fueron guardados." })
      // Refresh dashboard counters if provider is available
      try {
        await refetchDashboardData()
      } catch (e) {
        // If provider is not present (e.g. page not wrapped), ignore silently
      }
      // after successful update, go back to list so the user sees the updated list
      router.push("/tickets")
    } catch (e: any) {
      console.error("Error actualizando ticket:", e)
      toast({ title: "Error", description: e.message || "No se pudo actualizar el ticket", variant: "destructive" })
    } finally {
      setIsLoading(false)
    }
  }

  const handleRequestDelete = () => {
    setConfirmOpen(true)
  }

  const handlePerformDelete = async () => {
    if (!ticketId) return
    try {
      setDeleting(true)
      await TicketsService.delete(Number(ticketId))
      toast({ title: "Ticket eliminado", description: "El ticket fue eliminado correctamente." })
      router.push("/tickets")
    } catch (e: any) {
      console.error("Error eliminando ticket:", e)
      toast({ title: "Error", description: e?.message || "No se pudo eliminar el ticket", variant: 'destructive' })
    } finally {
      setDeleting(false)
      setConfirmOpen(false)
    }
  }

  const handleClaim = async () => {
    if (!ticketId) return
    try {
      setIsLoading(true)
      const updated = await TicketsService.claim(Number(ticketId))
      setTicket(updated)
      toast({ title: "Ticket reclamado", description: "Te asignaste correctamente al ticket." })
    } catch (e: any) {
      console.error("Error reclamando ticket:", e)
      toast({ title: "Error", description: e.message || "No se pudo reclamar el ticket", variant: "destructive" })
    } finally {
      setIsLoading(false)
    }
  }

  if (isLoading) {
    return (
      <DashboardLayout requiredRoles={["usuario", "colaborador", "soportista", "supervisor"]}>
        <div className="text-center py-12">Cargando ticket...</div>
      </DashboardLayout>
    )
  }

  if (!ticket) {
    return (
      <DashboardLayout requiredRoles={["usuario", "colaborador", "soportista", "supervisor"]}>
        <div className="text-center py-12">
          <h2 className="text-2xl font-bold">Ticket no encontrado</h2>
          <Button onClick={() => router.push("/tickets")} className="mt-4">
            Volver a Tickets
          </Button>
        </div>
      </DashboardLayout>
    )
  }

  const getStatusColor = (status: string) => {
    // Normalizar para aceptar tanto enums del backend (ABIERTO) como labels (Abierto)
    const label = mapBackendStatusToLabel(status || "")
    switch (label) {
      case "Abierto":
        return "bg-blue-500/10 text-blue-500 border-blue-500/20"
      case "En revisión":
        return "bg-purple-500/10 text-purple-500 border-purple-500/20"
      case "En proceso":
        return "bg-yellow-500/10 text-yellow-500 border-yellow-500/20"
      case "Finalizado":
        return "bg-green-500/10 text-green-500 border-green-500/20"
      default:
        return "bg-gray-500/10 text-gray-500 border-gray-500/20"
    }
  }

  const getPriorityColor = (priority: string) => {
    const val = (priority || "").toString().toLowerCase()
    if (val.includes("alta")) return "bg-red-500/10 text-red-500 border-red-500/20"
    if (val.includes("media")) return "bg-yellow-500/10 text-yellow-500 border-yellow-500/20"
    if (val.includes("baja")) return "bg-green-500/10 text-green-500 border-green-500/20"
    return "bg-gray-500/10 text-gray-500 border-gray-500/20"
  }

  function formatPriority(p: string) {
    const val = (p || "").toString().toLowerCase()
    if (val.includes("alta")) return "Alta"
    if (val.includes("media")) return "Media"
    if (val.includes("baja")) return "Baja"
    return p || ""
  }

  // remove duplicate placeholder handler (implemented above)

  return (
    <>
    <DashboardLayout requiredRoles={["usuario", "colaborador", "soportista", "supervisor"]}>
      <div className="space-y-6">
        <div>
          <Button variant="ghost" onClick={() => router.back()} className="mb-4">
            <ArrowLeft className="h-4 w-4 mr-2" />
            Volver
          </Button>
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <div>
              <h1 className="text-3xl font-bold">{ticket.id}</h1>
              <p className="text-muted-foreground">{ticket.title}</p>
            </div>
            {/* Removed development-only debug block (ROLE / AssignedTo) */}
            <div className="flex gap-2">
                    <Badge className={getStatusColor(ticketStatus)}>{mapBackendStatusToLabel(ticket.status || ticket.estado || ticketStatus)}</Badge>
                    <Badge className={getPriorityColor(ticketPriority)}>{formatPriority(ticketPriority || ticket.categoria || ticket.category)}</Badge>
                  </div>
          </div>
        </div>

        <div className="grid gap-6 lg:grid-cols-3">
          <div className="lg:col-span-2 space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Descripción</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-muted-foreground leading-relaxed">{ticket.description}</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <MessageSquare className="h-5 w-5" />
                  Seguimiento
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-4">
                  {(() => {
                    const commentsList = comments.length > 0 ? comments : (ticket.trackings || ticket.seguimientos || ticket.comments || [])
                    
                    return commentsList.length > 0 ? (
                      commentsList.map((comment: any, index: number) => (
                        <div key={index} className="border-l-2 border-primary pl-4 py-2">
                          <div className="flex items-center gap-2 mb-1">
                            <span className="font-medium">{comment.usuario?.nombreCompleto || comment.usuario?.nombre || comment.author || comment.user || 'Usuario'}</span>
                            <span className="text-xs text-muted-foreground">{formatDate(comment.createdAt || comment.date || comment.fecha || comment.fecha_registro)}</span>
                          </div>
                          <p className="text-sm text-muted-foreground">{comment.mensaje || comment.description || comment.descripcion || comment.text || comment.body || ''}</p>
                        </div>
                      ))
                    ) : (
                      <p className="text-sm text-muted-foreground">No hay seguimientos registrados</p>
                    )
                  })()}
                </div>

                {(userRole === "soportista" || userRole === "supervisor" || userRole === "admin") && (
                  <div className="space-y-2 pt-4 border-t">
                    <Textarea
                      id="newComment"
                      name="newComment"
                      aria-label="Agregar seguimiento"
                      placeholder="Agregar seguimiento..."
                      value={newComment}
                      onChange={(e) => setNewComment(e.target.value)}
                      rows={3}
                      autoComplete="off"
                    />
                      <Button onClick={handleAddComment} disabled={isLoading || !newComment.trim()}>
                        Agregar Seguimiento
                      </Button>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Información</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-start gap-3">
                  <User className="h-5 w-5 text-muted-foreground mt-0.5" />
                  <div>
                    <p className="text-sm font-medium">Usuario</p>
                    <p className="text-sm text-muted-foreground">{ticket.user?.nombreCompleto || ticket.user?.email || ''}</p>
                    <p className="text-xs text-muted-foreground">{ticket.user?.email || ''}</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <Calendar className="h-5 w-5 text-muted-foreground mt-0.5" />
                  <div>
                    <p className="text-sm font-medium">Fecha de Creación</p>
                    <p className="text-sm text-muted-foreground">{formatDate(
                      ticket.date || ticket.createdAt || ticket.fecha || ticket.created_at || ticket.created || ticket.fechaCreacion ||
                      ticket.fecha_creacion || ticket.fecha_registro || ticket.createdOn || ticket.created_on || 
                      ticket.created_date || ticket.dateCreated || ticket.createdAtUtc || ticket.created_at_utc
                    )}</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <Clock className="h-5 w-5 text-muted-foreground mt-0.5" />
                  <div>
                    <p className="text-sm font-medium">Plazo de Solución (SLA)</p>
                    <p className={`text-sm font-semibold ${
                      ticket.deadlineAt && new Date(ticket.deadlineAt) < new Date() && mapLabelToBackendStatus(ticketStatus) !== 'FINALIZADO'
                        ? 'text-red-500'
                        : 'text-muted-foreground'
                    }`}>
                      {ticket.deadlineAt ? formatDate(ticket.deadlineAt) : 'N/A'}
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <Clock className="h-5 w-5 text-muted-foreground mt-0.5" />
                  <div>
                    <p className="text-sm font-medium">Departamento</p>
                    <p className="text-sm text-muted-foreground">{ticket.department || ticket.departamento || ticket.user?.department || ticket.user?.departamento || ''}</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <User className="h-5 w-5 text-muted-foreground mt-0.5" />
                  <div>
                    <p className="text-sm font-medium">Soportista Asignado</p>
                    <p className="text-sm text-muted-foreground">{ticket.assignedTo?.nombreCompleto || ticket.assignedTo?.email || "Sin asignar"}</p>
                  </div>
                  </div>
                  <div className="mt-4">
                    <p className="text-sm font-medium">Evidencias</p>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {evidenceUrls && evidenceUrls.length > 0 ? (
                        evidenceUrls.map((u, i) => (
                          <img 
                            key={i} 
                            src={u} 
                            alt={`evidence-${i}`} 
                            className="h-20 w-20 object-cover rounded cursor-pointer hover:opacity-80 transition-opacity" 
                            onClick={() => handleImageClick(u)}
                          />
                        ))
                      ) : (
                        // fallback to older flexible rendering if evidenceUrls empty
                        (function renderEvidencesFlexibleFallback() {
                          try {
                            const candidates = [
                              ticket.evidenciaUrl,
                              ticket.evidencias,
                              ticket.evidence,
                              ticket.attachments,
                              ticket.images,
                            ]

                            for (const raw of candidates) {
                              if (!raw) continue
                              if (typeof raw === 'string') {
                                try {
                                  const parsed = JSON.parse(raw)
                                    if (Array.isArray(parsed)) {
                                    return parsed.map((u: string, i: number) => (
                                      <img 
                                        key={i} 
                                        src={u} 
                                        alt={`evidence-${i}`} 
                                        className="h-20 w-20 object-cover rounded cursor-pointer hover:opacity-80 transition-opacity" 
                                        onClick={() => handleImageClick(u)}
                                      />
                                    ))
                                  }
                                  if (typeof parsed === 'string') {
                                    return <img 
                                      src={parsed} 
                                      alt="evidence" 
                                      className="h-20 w-20 object-cover rounded cursor-pointer hover:opacity-80 transition-opacity" 
                                      onClick={() => handleImageClick(parsed)}
                                    />
                                  }
                                } catch (e) {
                                  return <img 
                                    src={raw} 
                                    alt="evidence" 
                                    className="h-20 w-20 object-cover rounded cursor-pointer hover:opacity-80 transition-opacity" 
                                    onClick={() => handleImageClick(raw)}
                                  />
                                }
                              }

                              if (Array.isArray(raw)) {
                                return raw.map((u: string, i: number) => (
                                  <img 
                                    key={i} 
                                    src={u} 
                                    alt={`evidence-${i}`} 
                                    className="h-20 w-20 object-cover rounded cursor-pointer hover:opacity-80 transition-opacity" 
                                    onClick={() => handleImageClick(u)}
                                  />
                                ))
                              }
                            }

                            if (ticket.evidenceUrl && typeof ticket.evidenceUrl === 'string') {
                              return <img 
                                src={ticket.evidenceUrl} 
                                alt="evidence" 
                                className="h-20 w-20 object-cover rounded cursor-pointer hover:opacity-80 transition-opacity" 
                                onClick={() => handleImageClick(ticket.evidenceUrl)}
                              />
                            }

                            return <span className="text-xs text-muted-foreground">No hay evidencias</span>
                          } catch (e) {
                            return null
                          }
                        })()
                      )}
                    </div>
                  </div>
                  {userRole === "soportista" && !ticket.assignedTo && (
                    <div className="ml-auto">
                      <Button size="sm" onClick={handleClaim} disabled={isLoading}>
                        Reclamar
                      </Button>
                    </div>
                  )}
              </CardContent>
            </Card>

                {(["soportista", "supervisor"].includes(userRole)) && (
              <Card>
                <CardHeader>
                  <CardTitle>Gestión</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <label id="label-ticketStatus" className="text-sm font-medium">Estado</label>
                    <Select aria-labelledby="label-ticketStatus" aria-label="Estado" value={ticketStatus ?? ""} onValueChange={setTicketStatus}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Abierto">Abierto</SelectItem>
                        <SelectItem value="En revisión">En revisión</SelectItem>
                        <SelectItem value="En proceso">En proceso</SelectItem>
                        <SelectItem value="Finalizado">Finalizado</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <label id="label-ticketPriority" className="text-sm font-medium">Prioridad</label>
                    <Select aria-labelledby="label-ticketPriority" aria-label="Prioridad" value={ticketPriority ?? ""} onValueChange={setTicketPriority}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Baja">Baja (48h)</SelectItem>
                        <SelectItem value="Media">Media (24h)</SelectItem>
                        <SelectItem value="Alta">Alta (6h)</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <Button className="w-full" onClick={handleUpdateTicket} disabled={isLoading}>
                    Guardar Cambios
                  </Button>
                  {(["supervisor", "admin"].includes(userRole)) && (
                    <div className="mt-4">
                      <label htmlFor="assignSoportista" className="text-sm font-medium">Asignar a Soportista</label>
                      <div className="flex gap-2 mt-2">
                        <select
                          id="assignSoportista"
                          name="assignSoportista"
                          className="flex-1 border rounded-md px-2 py-1"
                          value={selectedSoportista ?? ''}
                          onChange={(e) => setSelectedSoportista(Number(e.target.value) || null)}
                        >
                          <option value="">Seleccionar soportista</option>
                          {soportistas.map((s) => (
                            <option key={s.id} value={s.id}>{s.nombreCompleto || s.email || s.id}</option>
                          ))}
                        </select>
                        <Button
                          onClick={async () => {
                            if (!selectedSoportista) return toast({ title: 'Error', description: 'Selecciona un soportista', variant: 'destructive' })
                            try {
                              setIsLoading(true)
                              const updated = await TicketsService.assign(Number(ticketId), Number(selectedSoportista))
                              setTicket(updated)
                              toast({ title: 'Asignado', description: 'El ticket fue asignado correctamente.' })
                              // Redirect to the tickets list so the updated assignment is visible
                              router.push('/tickets')
                            } catch (err: any) {
                              console.error('Error asignando ticket:', err)
                              toast({ title: 'Error', description: err?.message || 'No se pudo asignar', variant: 'destructive' })
                            } finally {
                              setIsLoading(false)
                            }
                          }}
                        >Asignar</Button>
                      </div>
                    </div>
                  )}
                  <div className="mt-2">
                    {userRole === "supervisor" && (
                      <Dialog open={confirmOpen} onOpenChange={setConfirmOpen}>
                        <DialogTrigger asChild>
                          <Button className="w-full bg-red-50 text-red-700 border-red-200 hover:bg-red-100 hover:text-red-800 focus:ring-red-200 transition-colors duration-150 dark:bg-transparent dark:text-red-300 dark:hover:bg-red-600/10 dark:hover:text-red-200" variant="destructive" onClick={handleRequestDelete} disabled={deleting}>
                            Eliminar Ticket
                          </Button>
                        </DialogTrigger>

                        <DialogContent>
                          <DialogHeader>
                            <DialogTitle>Confirmar eliminación</DialogTitle>
                            <DialogDescription>¿Estás seguro de eliminar este ticket? Esta acción no se puede deshacer.</DialogDescription>
                          </DialogHeader>
                          <DialogFooter>
                            <div className="flex gap-2">
                              <Button variant="ghost" onClick={() => setConfirmOpen(false)} disabled={deleting}>Cancelar</Button>
                              <Button variant="destructive" className="bg-red-50 text-red-700 border-red-200 hover:bg-red-100 hover:text-red-800 transition-colors duration-150 dark:bg-transparent dark:text-red-300 dark:hover:bg-red-600/10 dark:hover:text-red-200" onClick={handlePerformDelete} disabled={deleting}>{deleting ? 'Eliminando...' : 'Eliminar'}</Button>
                            </div>
                          </DialogFooter>
                        </DialogContent>
                      </Dialog>
                    )}
                  </div>
                </CardContent>
              </Card>
            )}
            
          </div>
        </div>
      </div>
    </DashboardLayout>

    {/* Modal para visualizar imagen en tamaño completo */}
    <Dialog open={isImageModalOpen} onOpenChange={setIsImageModalOpen}>
      <DialogContent className="max-w-4xl w-full">
        <DialogHeader>
          <DialogTitle>Evidencia del Ticket</DialogTitle>
        </DialogHeader>
        <div className="flex items-center justify-center w-full">
          {selectedImage && (
            <img 
              src={selectedImage} 
              alt="Evidencia completa" 
              className="max-w-full max-h-[70vh] object-contain rounded"
            />
          )}
        </div>
        <DialogFooter>
          <Button 
            variant="outline" 
            onClick={() => setIsImageModalOpen(false)}
          >
            Cerrar
          </Button>
          {selectedImage && (
            <Button 
              onClick={() => window.open(selectedImage, '_blank')}
            >
              Abrir en nueva pestaña
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
      
      </>
    )
}
