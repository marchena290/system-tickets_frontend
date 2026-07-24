"use client"

import { useEffect, useState } from "react"
import { useRouter, useParams } from "next/navigation"
import DashboardLayout from "@/components/layout/dashboard-layout"
import { Card, CardContent, CardHeader } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { UsersService } from "@/lib/api/users"
import { useToast } from "@/hooks/use-toast"
import { sanitizeTextInput } from "@/lib/security"

export default function EditUserPage() {
  const router = useRouter()
  const params = useParams()
  const id = params?.id
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const [name, setName] = useState("")
  const [email, setEmail] = useState("")
  const [role, setRole] = useState("Colaborador")
  const [isActive, setIsActive] = useState(true)

  useEffect(() => {
    if (!id) return
    setLoading(true)
    ;(async () => {
      try {
        const u = await UsersService.getById(id)
        if (u) {
          setName(u.nombreCompleto || u.name || "")
          setEmail(u.email || "")
          const r = (u.rol?.nombre || u.role || u.rolNombre || "Colaborador").toString()
          setRole(r)
          setIsActive(typeof u.isActive === "boolean" ? u.isActive : !!(u.active || u.estado === "activo"))
        } else {
          setError("Usuario no encontrado")
        }
      } catch (e: any) {
        setError(e?.message || "Error cargando usuario")
      } finally {
        setLoading(false)
      }
    })()
  }, [id])

  const { toast } = useToast()

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!id) return
    setSaving(true)
    try {
      const payload = {
        nombreCompleto: sanitizeTextInput(name),
        email: sanitizeTextInput(email),
        // role may be nested depending on backend shape
        rol: { nombre: sanitizeTextInput(role) },
        isActive,
      }
      await UsersService.update(id, payload)
      toast({ title: "Usuario actualizado", description: "Los cambios se guardaron correctamente." })
      router.push("/users")
    } catch (e: any) {
      toast({ title: "Error", description: "No se pudo actualizar: " + (e?.message || ""), variant: 'destructive' })
    } finally {
      setSaving(false)
    }
  }

  return (
    <DashboardLayout requiredRoles={["supervisor"]}>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold">Editar Usuario</h1>
        </div>

        <Card>
          <CardHeader>
            <div className="text-sm text-muted-foreground">Editar campos y guarda los cambios</div>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div>Cargando...</div>
            ) : error ? (
              <div className="text-red-500">{error}</div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium mb-1">Nombre</label>
                  <Input value={name} onChange={(e) => setName((e.target as HTMLInputElement).value)} />
                </div>

                <div>
                  <label className="block text-sm font-medium mb-1">Correo</label>
                  <Input value={email} onChange={(e) => setEmail((e.target as HTMLInputElement).value)} />
                </div>

                <div>
                  <label className="block text-sm font-medium mb-1">Rol</label>
                  <select value={role} onChange={(e) => setRole(e.target.value)} className="block w-full rounded-md border p-2 bg-white dark:bg-gray-800 text-gray-900 dark:text-white">
                    <option className="text-gray-900 dark:text-white bg-white dark:bg-gray-800">Colaborador</option>
                    <option className="text-gray-900 dark:text-white bg-white dark:bg-gray-800">Soportista</option>
                    <option className="text-gray-900 dark:text-white bg-white dark:bg-gray-800">Supervisor</option>
                    <option className="text-gray-900 dark:text-white bg-white dark:bg-gray-800">Cliente</option>
                  </select>
                </div>

                <div className="flex items-center gap-2">
                  <Checkbox checked={isActive} onCheckedChange={(v) => setIsActive(!!v)} />
                  <span className="text-sm">Activo</span>
                </div>

                <div className="flex gap-2">
                  <Button type="submit" disabled={saving}>{saving ? "Guardando..." : "Guardar"}</Button>
                  <Button variant="ghost" onClick={() => router.push("/users")}>Cancelar</Button>
                </div>
              </form>
            )}
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  )
}
