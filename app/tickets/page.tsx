"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import DashboardLayout from "@/components/layout/dashboard-layout"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Badge } from "@/components/ui/badge"
import { Search, Filter, Plus } from "lucide-react"
// Removed mockTickets fallback: rely only on backend data
import { TicketsService } from "@/lib/api/tickets"
import { useToast } from "@/hooks/use-toast"
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogDescription, DialogTrigger } from "@/components/ui/dialog"

export default function TicketsPage() {
  const router = useRouter()
  const [userRole, setUserRole] = useState("")
  const [userName, setUserName] = useState<string | null>("")
  const [createAllowed, setCreateAllowed] = useState(false)
  const [searchTerm, setSearchTerm] = useState("")
  const [statusFilter, setStatusFilter] = useState("all")
  const [typeFilter, setTypeFilter] = useState("all")
  const [priorityFilter, setPriorityFilter] = useState("all")
  const [tickets, setTickets] = useState<any[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const { toast } = useToast()
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [deletingId, setDeletingId] = useState<number | null>(null)
  const [deleting, setDeleting] = useState(false)
  const [userEmail, setUserEmail] = useState<string | null>(null)

  useEffect(() => {
    const role = localStorage.getItem("userRole")
    if (!role) {
      router.push("/")
    } else {
      setUserRole(role.toLowerCase())
    }
  }, [router])

  useEffect(() => {
    const userStr = localStorage.getItem("user")
    if (userStr) {
      try {
        const user = JSON.parse(userStr)
        setUserName(user.nombreCompleto || user.email || "")
        setUserEmail(user.email || null)
        const roleName = (user?.rol?.name || user?.rol?.nombre || user?.role || "").toString().toUpperCase()
        // allow create for SUPERVISOR, COLABORADOR, CLIENTE (and USUARIO for compatibility)
        const allowed = ["SUPERVISOR", "COLABORADOR", "CLIENTE", "USUARIO"].includes(roleName)
        setCreateAllowed(allowed)
      } catch (e) {
        // ignore
      }
    }
  }, [])

  useEffect(() => {
    const fetchTickets = async () => {
      setIsLoading(true)
      try {
          const data = await TicketsService.getAll()
          setTickets(data)
        } catch (e) {
          toast({ title: "Error", description: "No se pudieron cargar los tickets", variant: "destructive" })
        } finally {
          setIsLoading(false)
        }
    }

    fetchTickets()
  }, [toast])

  // expose fetch function for manual refresh / after actions
  const refreshTickets = async () => {
    setIsLoading(true)
    try {
      const data = await TicketsService.getAll()
      setTickets(data)
    } catch (e) {
      toast({ title: "Error", description: "No se pudo actualizar la lista", variant: "destructive" })
    } finally {
      setIsLoading(false)
    }
  }

  const handleClaim = async (id: number) => {
    try {
      setIsLoading(true)
      await TicketsService.claim(id)
      toast({ title: "Ticket reclamado", description: "Te asignaste correctamente al ticket." })
      await refreshTickets()
    } catch (e: any) {
      toast({ title: "Error", description: e.message || "No se pudo reclamar el ticket", variant: "destructive" })
    } finally {
      setIsLoading(false)
    }
  }

  const requestDelete = (id: number) => {
    setDeletingId(id)
    setConfirmOpen(true)
  }

  const performDelete = async () => {
    if (!deletingId) return
    try {
      setDeleting(true)
      await TicketsService.delete(deletingId)
      toast({ title: "Ticket eliminado", description: "El ticket fue eliminado correctamente." })
      // refresh list
      await refreshTickets()
    } catch (e: any) {
      toast({ title: "Error", description: e?.message || "No se pudo eliminar el ticket", variant: 'destructive' })
    } finally {
      setDeleting(false)
      setConfirmOpen(false)
      setDeletingId(null)
    }
  }

  const filteredTickets = (tickets || []).filter((ticket: any) => {
    // map backend ticket fields to UI fields when necessary
    const title = ticket.title || ticket.asunto || ""
    const id = ticket.id ? String(ticket.id) : ""
    const user = ticket.user?.nombreCompleto || ticket.user?.email || ticket.creador?.nombreCompleto || ticket.creador?.email || ""
    const status = ticket.status || ticket.estado || ""
    const type = ticket.type || ticket.tipo || ""
    const priority = ticket.priority || ticket.categoria || ticket.category || ""

    const matchesSearch =
      title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      id.toLowerCase().includes(searchTerm.toLowerCase()) ||
      user.toLowerCase().includes(searchTerm.toLowerCase())

    const matchesStatus = statusFilter === "all" || mapBackendStatusToLabel(status) === statusFilter
    const matchesType = typeFilter === "all" || (type || "") === typeFilter
    const matchesPriority = priorityFilter === "all" || formatPriority(priority) === priorityFilter

    // If user is soportista, show tickets assigned to them AND unassigned tickets (so they can claim)
    if (userRole === "soportista") {
      const assignedName = ticket.assignedTo?.nombreCompleto || ticket.assignedTo?.email || ticket.soportista?.nombreCompleto || ticket.soportista?.email || null
      const assignedMatch = assignedName ? String(assignedName).toLowerCase() === (userName || "").toLowerCase() : false
      const isUnassigned = !ticket.assignedTo && !ticket.soportista
      return (assignedMatch || isUnassigned) && matchesSearch && matchesStatus && matchesType && matchesPriority
    }

    return matchesSearch && matchesStatus && matchesType && matchesPriority
  })

  const unassignedCount = (tickets || []).filter((t: any) => !t.assignedTo && !t.soportista).length

  const getStatusColor = (status: string) => {
    // Acepta tanto el valor devuelto por el backend (ej. 'ABIERTO')
    // como la etiqueta en español (ej. 'Abierto'). Normalizamos al label.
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

  const mapBackendStatusToLabel = (s: string) => {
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
        // try to beautify
        return s || ""
    }
  }

  const formatDate = (d: any) => {
    if (!d) return ""
    try {
      const dt = new Date(d)
      // Use explicit locale to ensure server/client produce the same formatted string
      return dt.toLocaleString("es-ES")
    } catch (e) {
      return String(d)
    }
  }

  const getPriorityColor = (priority: string) => {
    const val = (priority || "").toString().toLowerCase()
    if (val.includes("alta")) return "bg-red-500/10 text-red-500 border-red-500/20"
    if (val.includes("media")) return "bg-yellow-500/10 text-yellow-500 border-yellow-500/20"
    if (val.includes("baja")) return "bg-green-500/10 text-green-500 border-green-500/20"
    return "bg-gray-500/10 text-gray-500 border-gray-500/20"
  }

  const formatPriority = (p: string) => {
    const val = (p || "").toString().toLowerCase()
    if (val.includes("alta")) return "Alta"
    if (val.includes("media")) return "Media"
    if (val.includes("baja")) return "Baja"
    return p || ""
  }

  return (
    <DashboardLayout requiredRoles={["usuario", "colaborador", "soportista", "supervisor"]}>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <h1 className="text-3xl font-bold">{userRole === "usuario" || userRole === "colaborador" ? "Mis Tickets" : "Gestión de Tickets"}</h1>
            <p className="text-muted-foreground">
              {userRole === "usuario" || userRole === "colaborador"
                ? "Historial de solicitudes de soporte"
                : "Administra y da seguimiento a los tickets"}
            </p>
          </div>
            
          {createAllowed && (
            <Button onClick={() => router.push("/tickets/new")}> 
              <Plus className="h-4 w-4 mr-2" />
              Nuevo Ticket
            </Button>
          )}
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Filter className="h-5 w-5" />
              Filtros
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
              <div className="relative">
                <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Buscar tickets..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-9"
                />
              </div>
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger>
                  <SelectValue placeholder="Estado" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todos los estados</SelectItem>
                  <SelectItem value="Abierto">Abierto</SelectItem>
                  <SelectItem value="En revisión">En revisión</SelectItem>
                  <SelectItem value="En proceso">En proceso</SelectItem>
                  <SelectItem value="Finalizado">Finalizado</SelectItem>
                </SelectContent>
              </Select>
              <Select value={typeFilter} onValueChange={setTypeFilter}>
                <SelectTrigger>
                  <SelectValue placeholder="Tipo" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todos los tipos</SelectItem>
                  <SelectItem value="Redes">Redes</SelectItem>
                  <SelectItem value="Software">Software</SelectItem>
                  <SelectItem value="Hardware">Hardware</SelectItem>
                </SelectContent>
              </Select>
              <Select value={priorityFilter} onValueChange={setPriorityFilter}>
                <SelectTrigger>
                  <SelectValue placeholder="Prioridad" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todas las prioridades</SelectItem>
                  <SelectItem value="Alta">Alta</SelectItem>
                  <SelectItem value="Media">Media</SelectItem>
                  <SelectItem value="Baja">Baja</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="border-b">
                  <tr className="text-left">
                    <th className="p-4 font-medium text-muted-foreground">ID</th>
                    <th className="p-4 font-medium text-muted-foreground">Título</th>
                    <th className="p-4 font-medium text-muted-foreground">Usuario</th>
                    <th className="p-4 font-medium text-muted-foreground">Tipo</th>
                    <th className="p-4 font-medium text-muted-foreground">Prioridad</th>
                    <th className="p-4 font-medium text-muted-foreground">Estado</th>
                    <th className="p-4 font-medium text-muted-foreground">Soportista</th>
                    <th className="p-4 font-medium text-muted-foreground">Fecha</th>
                    <th className="p-4 font-medium text-muted-foreground">Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  {isLoading ? (
                    <tr>
                      <td className="p-4" colSpan={9}>
                        Cargando tickets...
                      </td>
                    </tr>
                  ) : (
                    filteredTickets.map((ticket: any) => (
                      <tr key={ticket.id} className="border-b hover:bg-muted/50 transition-colors">
                      <td className="p-4 font-mono text-sm">{ticket.id}</td>
                      <td className="p-4 font-medium">{ticket.title || ticket.asunto}</td>
                      <td className="p-4 text-sm">{ticket.user?.nombreCompleto || ticket.user?.email || ticket.creador?.nombreCompleto}</td>
                      <td className="p-4">
                        <Badge variant="outline">{ticket.type || ticket.tipo}</Badge>
                      </td>
                      <td className="p-4">
                        <Badge className={getPriorityColor(ticket.priority || ticket.categoria || ticket.category)}>{formatPriority(ticket.priority || ticket.categoria || ticket.category)}</Badge>
                      </td>
                      <td className="p-4">
                        <Badge className={getStatusColor(ticket.status || ticket.estado)}>{mapBackendStatusToLabel(ticket.status || ticket.estado)}</Badge>
                      </td>
                      <td className="p-4 text-sm">{ticket.assignedTo?.nombreCompleto || ticket.assignedTo?.email || ticket.soportista?.nombreCompleto || "Sin asignar"}</td>
                      <td className="p-4 text-sm text-muted-foreground">{formatDate(ticket.fechaCreacion || ticket.createdAt || ticket.date)}</td>
                      <td className="p-4">
                        <div className="flex items-center gap-2">
                          {!(userRole === "soportista" && !ticket.assignedTo && !ticket.soportista) && (
                            <Button variant="ghost" size="sm" onClick={() => router.push(`/tickets/${ticket.id}`)}>
                              Ver
                            </Button>
                          )}
                          {userRole === "supervisor" && (
                            <Dialog open={confirmOpen} onOpenChange={setConfirmOpen}>
                                <DialogTrigger asChild>
                                <Button variant="destructive" size="sm" className="bg-red-50 text-red-700 border-red-200 hover:bg-red-100 hover:text-red-800 focus:ring-red-200 transition-colors duration-150 dark:bg-transparent dark:text-red-300 dark:hover:bg-red-600/10 dark:hover:text-red-200" onClick={() => requestDelete(ticket.id)}>Eliminar</Button>
                              </DialogTrigger>

                              <DialogContent>
                                <DialogHeader>
                                  <DialogTitle>Confirmar eliminación</DialogTitle>
                                  <DialogDescription>¿Eliminar ticket? Esta acción no se puede deshacer.</DialogDescription>
                                </DialogHeader>
                                <DialogFooter>
                                  <div className="flex gap-2">
                                    <Button variant="ghost" onClick={() => setConfirmOpen(false)}>Cancelar</Button>
                                    <Button variant="destructive" className="bg-red-50 text-red-700 border-red-200 hover:bg-red-100 hover:text-red-800 transition-colors duration-150 dark:bg-transparent dark:text-red-300 dark:hover:bg-red-600/10 dark:hover:text-red-200" onClick={performDelete} disabled={deleting}>{deleting ? 'Eliminando...' : 'Eliminar'}</Button>
                                  </div>
                                </DialogFooter>
                              </DialogContent>
                            </Dialog>
                          )}
                          {userRole === "soportista" && !ticket.assignedTo && (
                            <div className="flex items-center gap-2">
                              <Button variant="secondary" size="sm" onClick={() => handleClaim(ticket.id)} disabled={isLoading}>
                                Reclamar
                              </Button>
                              
                            </div>
                          )}
                        </div>
                      </td>
                    </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  )
}
