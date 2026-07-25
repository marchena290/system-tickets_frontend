"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import DashboardLayout from "@/components/layout/dashboard-layout"
import { Card, CardContent, CardHeader } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Search, UserPlus, Edit, Trash2 } from "lucide-react"
import { UsersService } from "@/lib/api/users"
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogDescription, DialogTrigger } from "@/components/ui/dialog"
import { useToast } from "@/hooks/use-toast"
import DeactivateUserButton from "@/components/users/DeactivateUserButton"
import ReactivateUserButton from "@/components/users/ReactivateUserButton"
import CreateUserModal from "@/components/users/CreateUserModal"
import { readStoredRole } from "@/lib/security"

export default function UsersPage() {
  const router = useRouter()
  const [userRole, setUserRole] = useState("")
  const [searchTerm, setSearchTerm] = useState("")
  const [users, setUsers] = useState<any[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [currentUserId, setCurrentUserId] = useState<number | null>(null)
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [deletingId, setDeletingId] = useState<number | string | null>(null)
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false)
  const { toast } = useToast()

  useEffect(() => {
    const role = readStoredRole()
    if (!role || role !== "supervisor") {
      router.push("/dashboard")
    } else {
      setUserRole(role)
    }
    const fetchUsers = async () => {
      setIsLoading(true)
      try {
        const u = await UsersService.getAll()
        setUsers(u || [])
      } catch (e) {
        console.error("Error cargando usuarios:", e)
      } finally {
        setIsLoading(false)
      }
    }

    fetchUsers()

    // Try to detect current user id from localStorage or JWT
    const detectCurrentUserId = () => {
      try {
        // common stored keys
        const rawUser = localStorage.getItem("user")
        if (rawUser) {
          try {
            const parsed = JSON.parse(rawUser)
            if (parsed && (parsed.id || parsed.userId)) {
              setCurrentUserId(parsed.id || parsed.userId)
              return
            }
          } catch {}
        }

        const rawId = localStorage.getItem("userId")
        if (rawId) {
          const n = Number(rawId)
          if (!Number.isNaN(n)) {
            setCurrentUserId(n)
            return
          }
        }

        const token = localStorage.getItem("access_token")
        if (token) {
          const parts = token.split(".")
          if (parts.length >= 2) {
            try {
              const payload = JSON.parse(atob(parts[1].replace(/-/g, "+").replace(/_/g, "/")))
              // common claims: sub, id
              if (payload.sub) {
                const n = Number(payload.sub)
                if (!Number.isNaN(n)) {
                  setCurrentUserId(n)
                  return
                }
              }
              if (payload.id) {
                const n = Number(payload.id)
                if (!Number.isNaN(n)) {
                  setCurrentUserId(n)
                  return
                }
              }
            } catch (e) {
              // ignore
            }
          }
        }
      } catch (e) {
        // ignore
      }
    }

    detectCurrentUserId()
  }, [router])

  const filteredUsers = (users || []).filter((user) => {
    const name = (user.nombreCompleto || user.name || "").toString().toLowerCase()
    const email = (user.email || "").toString().toLowerCase()
    const dept = (user.departamento || user.department || "").toString().toLowerCase()
    return name.includes(searchTerm.toLowerCase()) || email.includes(searchTerm.toLowerCase()) || dept.includes(searchTerm.toLowerCase())
  })

  const getUserActive = (user: any) => {
    // prefer explicit boolean fields
    if (typeof user.isActive === "boolean") return user.isActive
    if (typeof user.active === "boolean") return user.active

    // fall back to string fields like 'estado' or 'status'
    const statusStr = (user.estado || user.status || "").toString().toLowerCase()
    if (statusStr.includes("act")) return true

    return false
  }

  const getUserActiveLabel = (user: any) => (getUserActive(user) ? "Activo" : "Inactivo")

  const getRoleBadge = (role: string) => {
    switch (role) {
      case "Supervisor":
        return <Badge className="bg-purple-500/10 text-purple-500 border-purple-500/20">Supervisor</Badge>
      case "Soportista":
        return <Badge className="bg-blue-500/10 text-blue-500 border-blue-500/20">Soportista</Badge>
      case "Colaborador":
        return <Badge className="bg-emerald-500/10 text-emerald-500 border-emerald-500/20">Colaborador</Badge>
      case "Cliente":
        return <Badge className="bg-orange-500/10 text-orange-500 border-orange-500/20">Cliente</Badge>
      case "Usuario":
        return <Badge className="bg-gray-500/10 text-gray-500 border-gray-500/20">Usuario</Badge>
      default:
        return <Badge variant="outline">{role}</Badge>
    }
  }

  const ROLE_ID_LABELS: Record<string, string> = {
    "1": "Colaborador",
    "2": "Soportista",
    "3": "Supervisor",
    "7": "Cliente",
  }

  const getRoleLabel = (user: any) => {
    // prefer nested relation name
    if (user?.rol?.nombre) return user.rol.nombre
    if (user?.rolNombre) return user.rolNombre
    if (user?.rol_id) return ROLE_ID_LABELS[String(user.rol_id)] || String(user.rol_id)
    if (user?.rolId) return ROLE_ID_LABELS[String(user.rolId)] || String(user.rolId)

    // role can be numeric id or a string name
    if (typeof user.role === "number") return ROLE_ID_LABELS[String(user.role)] || String(user.role)
    if (typeof user.role === "string") return user.role

    return ""
  }

  const handleEdit = (id: number | string) => {
    try {
      router.push(`/users/${id}/edit`)
    } catch (e) {
      // fallback
      // eslint-disable-next-line no-console
      console.log("Edit user", id)
    }
  }

  const requestDelete = (id: number | string) => {
    if (Number(id) === Number(currentUserId)) {
      toast({ title: "No permitido", description: "No puedes eliminar tu propio usuario.", variant: 'destructive' })
      return
    }
    setDeletingId(id)
    setConfirmOpen(true)
  }

  const performDelete = async () => {
    if (!deletingId) return
    try {
      await UsersService.delete(deletingId)
      setUsers((prev) => (prev || []).filter((u) => String(u.id) !== String(deletingId)))
      toast({ title: "Usuario eliminado", description: "El usuario fue eliminado correctamente." })
    } catch (e: any) {
      console.error("Error eliminando usuario:", e)
      toast({ title: "Error", description: "No se pudo eliminar el usuario: " + (e?.message || ''), variant: 'destructive' })
    } finally {
      setConfirmOpen(false)
      setDeletingId(null)
    }
  }

  const handleUserDeactivated = async () => {
    // Recargar la lista de usuarios
    setIsLoading(true)
    try {
      const u = await UsersService.getAll()
      setUsers(u || [])
      toast({ title: "Usuario desactivado", description: "El usuario fue desactivado correctamente." })
    } catch (e) {
      console.error("Error recargando usuarios:", e)
    } finally {
      setIsLoading(false)
    }
  }

  const handleApiError = (error: Error) => {
    toast({ 
      title: "Error", 
      description: error.message || "No se pudo desactivar el usuario.", 
      variant: "destructive" 
    })
  }

  const handleUserReactivated = async () => {
    // Recargar la lista de usuarios
    setIsLoading(true)
    try {
      const u = await UsersService.getAll()
      setUsers(u || [])
      toast({ title: "Usuario reactivado", description: "El usuario fue reactivado correctamente." })
    } catch (e) {
      console.error("Error recargando usuarios:", e)
    } finally {
      setIsLoading(false)
    }
  }

  const handleUserCreated = (newUser: any) => {
    // Agregar el nuevo usuario a la lista
    setUsers((prev) => [...prev, newUser])
    toast({ 
      title: "Usuario creado", 
      description: "El nuevo usuario fue creado exitosamente." 
    })
  }

  return (
    <DashboardLayout requiredRoles={["supervisor"]}>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <h1 className="text-3xl font-bold">Gestión de Usuarios</h1>
            <p className="text-muted-foreground">Administra usuarios, roles y permisos del sistema</p>
          </div>
          <Button onClick={() => setIsCreateModalOpen(true)}>
            <UserPlus className="h-4 w-4 mr-2" />
            Nuevo Usuario
          </Button>
        </div>

        <Card>
          <CardHeader>
            <div className="flex items-center gap-4">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Buscar usuarios..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-9"
                />
              </div>
            </div>
          </CardHeader>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="border-b">
                  <tr className="text-left">
                    <th className="p-4 font-medium text-muted-foreground">Nombre</th>
                    <th className="p-4 font-medium text-muted-foreground">Correo</th>
                    <th className="p-4 font-medium text-muted-foreground">Rol</th>
                    <th className="p-4 font-medium text-muted-foreground">Departamento</th>
                    <th className="p-4 font-medium text-muted-foreground">Estado</th>
                    <th className="p-4 font-medium text-muted-foreground">Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredUsers.map((user) => {
                    const isCurrent = currentUserId !== null && Number(user.id) === Number(currentUserId)
                    const trClass = "border-b hover:bg-muted/50 transition-colors"

                    return (
                      <tr key={user.id} className={trClass}>
                        <td className="p-4 font-medium">
                          {user.nombreCompleto || user.name}
                          {isCurrent ? <span className="ml-2 text-xs font-medium text-muted-foreground">(Tú)</span> : null}
                        </td>

                        <td className="p-4 text-sm text-muted-foreground">{user.email}</td>
                        <td className="p-4">{getRoleBadge(getRoleLabel(user))}</td>
                        <td className="p-4 text-sm">{user.departamento || user.department || ""}</td>
                        <td className="p-4">
                          <Badge
                            className={
                              getUserActive(user)
                                ? "bg-green-500/10 text-green-500 border-green-500/20"
                                : "bg-red-500/10 text-red-500 border-red-500/20"
                            }
                          >
                            {getUserActiveLabel(user)}
                          </Badge>
                        </td>

                        <td className="p-4">
                          <div className="flex gap-2">
                            <Button variant="ghost" size="sm" onClick={() => handleEdit(user.id)}>
                              <Edit className="h-4 w-4" />
                            </Button>
                            {getUserActive(user) ? (
                              <DeactivateUserButton
                                userId={user.id}
                                userName={user.nombreCompleto || user.name}
                                onDeactivated={handleUserDeactivated}
                                onApiError={handleApiError}
                                disabled={isCurrent}
                              />
                            ) : (
                              <ReactivateUserButton
                                userId={user.id}
                                userName={user.nombreCompleto || user.name}
                                onReactivated={handleUserReactivated}
                                onApiError={handleApiError}
                              />
                            )}
                            <Dialog open={confirmOpen} onOpenChange={setConfirmOpen}>
                              <DialogTrigger asChild>
                                <Button
                                  variant="destructive"
                                  size="sm"
                                  className="bg-red-50 text-red-700 border-red-200 hover:bg-red-100 hover:text-red-800 focus:ring-red-200 transition-colors duration-150 dark:bg-transparent dark:text-red-300 dark:hover:bg-red-600/10 dark:hover:text-red-200"
                                  onClick={() => requestDelete(user.id)}
                                  disabled={isCurrent}
                                  title={isCurrent ? "No puedes eliminar tu propio usuario" : "Eliminar usuario"}
                                >
                                  <Trash2 className="h-4 w-4" />
                                </Button>
                              </DialogTrigger>

                              <DialogContent>
                                <DialogHeader>
                                  <DialogTitle>Confirmar eliminación</DialogTitle>
                                  <DialogDescription>
                                    ¿Eliminar usuario? Esta acción no se puede deshacer.
                                  </DialogDescription>
                                </DialogHeader>
                                <DialogFooter>
                                  <div className="flex gap-2">
                                    <Button variant="ghost" onClick={() => setConfirmOpen(false)}>Cancelar</Button>
                                    <Button variant="destructive" className="bg-red-50 text-red-700 border-red-200 hover:bg-red-100 hover:text-red-800 transition-colors duration-150 dark:bg-transparent dark:text-red-300 dark:hover:bg-red-600/10 dark:hover:text-red-200" onClick={performDelete}>Eliminar</Button>
                                  </div>
                                </DialogFooter>
                              </DialogContent>
                            </Dialog>
                          </div>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      </div>

      <CreateUserModal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        onUserCreated={handleUserCreated}
      />
    </DashboardLayout>
  )
}
