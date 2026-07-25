"use client"

import { useEffect, useState, useCallback } from "react"
import { useDashboardRefresher } from "@/context/DashboardContext"
import { useRouter } from "next/navigation"
import DashboardLayout from "@/components/layout/dashboard-layout"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Ticket, Clock, CheckCircle2, AlertCircle, TrendingUp, Users } from "lucide-react"
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from "recharts"
import { TicketsService } from "@/lib/api/tickets"
import { ReportsService } from "@/lib/api/reports"
import { API_URL, getAuthHeaders } from "@/lib/api/config"
import { useToast } from "@/hooks/use-toast"
import { Button } from "@/components/ui/button"
import { Mail } from "lucide-react"
import { Spinner } from "@/components/ui/spinner"
import { computeSupporterMetrics } from "@/lib/utils/dashboardMetrics"
import { formatSecondsToTime } from "@/lib/utils/formatTime"
import { readStoredRole } from "@/lib/security"

const COLORS = ["#6366f1", "#8b5cf6", "#ec4899"]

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

const CustomTooltip = ({ active, payload, label }: any) => {
  if (active && payload && payload.length) {
    return (
      <div className="bg-popover border border-border rounded-lg shadow-lg p-3">
        <p className="text-popover-foreground font-medium">{label}</p>
        {payload.map((entry: any, index: number) => (
          <p key={index} className="text-sm" style={{ color: entry.color }}>
            {entry.name}: {entry.value}
          </p>
        ))}
      </div>
    )
  }
  return null
}

export default function DashboardPage() {
  const router = useRouter()
  const [userRole, setUserRole] = useState("")
  const [userName, setUserName] = useState("")
  const [currentUser, setCurrentUser] = useState<any | null>(null)
  const [tickets, setTickets] = useState<any[]>([])
  const [ticketsByType, setTicketsByType] = useState<any[]>([])
  const [ticketsByMonth, setTicketsByMonth] = useState<any[]>([])
  const [summary, setSummary] = useState<any | null>(null)
  const [dashboardMetrics, setDashboardMetrics] = useState<any | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [sendingReport, setSendingReport] = useState(false)
  const { toast } = useToast()

  // Stable fetchData function exposed to provider
  const fetchData = useCallback(async () => {
    const role = readStoredRole()
    const name = localStorage.getItem("userName")
    // load user object if available
    try {
      const rawUser = localStorage.getItem('user') || ''
      const parsed = rawUser ? JSON.parse(rawUser) : null
      setCurrentUser(parsed)
    } catch (e) {
      setCurrentUser(null)
    }
    if (!role) {
      router.push("/")
      return
    } else {
      setUserRole(role)
      setUserName(name || "")
    }

    setIsLoading(true)
    try {
      const t = await TicketsService.getAll()
      setTickets(t || [])

      // Compute tickets by type
      const byTypeMap: Record<string, number> = {}
      ;(t || []).forEach((tk: any) => {
        const type = (tk.type || tk.tipo || "Desconocido").toString()
        byTypeMap[type] = (byTypeMap[type] || 0) + 1
      })
      setTicketsByType(Object.keys(byTypeMap).map((k) => ({ name: k, value: byTypeMap[k] })))

      // Compute tickets by month (last 6 months)
      const monthsMap: Record<string, number> = {}
      ;(t || []).forEach((tk: any) => {
        const d = new Date(tk.fechaCreacion || tk.createdAt || tk.date)
        if (isNaN(d.getTime())) return
        const key = d.toLocaleString("es-ES", { month: "short", year: "numeric" })
        monthsMap[key] = (monthsMap[key] || 0) + 1
      })
      setTicketsByMonth(Object.keys(monthsMap).map((m) => ({ month: m, tickets: monthsMap[m] })))

      // Try to fetch summary (only supervisors should request reports)
      try {
        if (role && role.toLowerCase() === "supervisor") {
          const s = await ReportsService.getSummary()
          setSummary(s)
        }

        // Fetch new dashboard metrics endpoint (no dates, global by default)
        try {
          const resp = await fetch(`${API_URL}/dashboard/metrics`, {
            method: "GET",
            headers: getAuthHeaders(),
          })
          if (resp.ok) {
            const metrics = await resp.json()
            setDashboardMetrics(metrics)
          } else {
            const text = await resp.text().catch(() => '')
            console.warn('Could not load /dashboard/metrics', resp.status, text)
          }
        } catch (err) {
          console.warn('Error fetching /dashboard/metrics', err)
        }
      } catch (err) {
        // ignore if not available or permission denied
      }
    } catch (e) {
      console.error("Error cargando datos de dashboard:", e)
    } finally {
      setIsLoading(false)
    }
  }, [router, setUserRole, setUserName, setTickets, setTicketsByType, setTicketsByMonth, setSummary, setIsLoading])

  useEffect(() => {
    fetchData()
  }, [router, fetchData])

  // register the fetchData function with the global provider so other components can trigger a refresh
  const { registerRefetch } = useDashboardRefresher()
  useEffect(() => {
    try {
      registerRefetch(fetchData)
    } catch (e) {
      // ignore registration errors
    }
    return () => {
      try {
        registerRefetch(null)
      } catch (e) {
        // ignore
      }
    }
  }, [fetchData, registerRefetch])

  const stats = (() => {
    if (userRole === "usuario" || userRole === "colaborador") {
      const isSupervisor = ((currentUser?.rol || currentUser?.role) || '').toString().toUpperCase() === 'SUPERVISOR'
      const base = [
        { title: "Mis Tickets", value: String((tickets || []).length), icon: Ticket, color: "text-blue-500" },
        { title: "En Proceso", value: String((tickets || []).filter((t) => (t.status || t.estado || "").toString().toUpperCase() === "EN_PROGRESO").length), icon: Clock, color: "text-yellow-500" },
        { title: "Finalizados", value: String((tickets || []).filter((t) => (t.status || t.estado || "").toString().toUpperCase() === "FINALIZADO").length), icon: CheckCircle2, color: "text-green-500" },
      ]

      if (isSupervisor) {
        base.push({ title: "Tiempo Promedio", value: summary?.averageTime ? formatSecondsToTime(summary.averageTime) : "--", icon: TrendingUp, color: "text-purple-500" })
      }

      return base
    }
    // Utility to check if a Date is today
    const isToday = (date: Date): boolean => {
      if (!date || !(date instanceof Date) || isNaN(date.getTime())) return false
      const today = new Date()
      return (
        date.getDate() === today.getDate() &&
        date.getMonth() === today.getMonth() &&
        date.getFullYear() === today.getFullYear()
      )
    }

    if (userRole === "soportista") {
      const userId = currentUser?.id ?? null
      const { assignedCount, pendingCount, resolvedTodayCount } = computeSupporterMetrics(tickets, userId)
      return [
        { title: "Tickets Asignados", value: String(assignedCount), icon: Ticket, color: "text-blue-500" },
        { title: "Pendientes", value: String(pendingCount), icon: Clock, color: "text-yellow-500" },
        { title: "Resueltos Hoy", value: String(resolvedTodayCount), icon: CheckCircle2, color: "text-green-500" },
        { title: "Alta Prioridad", value: String((tickets || []).filter((t) => ((t.category || t.categoria || t.priority) || "").toString().toLowerCase().includes("alta")).length), icon: AlertCircle, color: "text-red-500" },
      ]
    }
    // Prefer dashboardMetrics (new endpoint) then fallback to summary or local calculations
    const resolvedCount = dashboardMetrics?.resueltosEsteMes ?? summary?.byStatus?.find((s: any) => ((s.status || s.estado || '').toString().toUpperCase() === 'FINALIZADO'))?.count ?? summary?.resolvedThisMonth ?? 0

    return [
      { title: "Total Tickets", value: String(dashboardMetrics?.totalTickets ?? summary?.totalTickets ?? (tickets || []).length), icon: Ticket, color: "text-blue-500" },
      { title: "Soportistas Activos", value: String(dashboardMetrics?.soportistasActivos ?? summary?.activeSoportistasCount ?? "--"), icon: Users, color: "text-purple-500" },
      { title: "Resueltos Este Mes", value: String(resolvedCount ?? "--"), icon: CheckCircle2, color: "text-green-500" },
      { title: "Tiempo Promedio", value: dashboardMetrics?.tiempoPromedioResolucion ?? (summary?.averageTime ? formatSecondsToTime(summary.averageTime) : "--"), icon: TrendingUp, color: "text-yellow-500" },
    ]
  })()

  return (
    <DashboardLayout requiredRoles={["usuario", "colaborador", "soportista", "supervisor"]}>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold text-balance">Bienvenido, {userName}</h1>
          <p className="text-muted-foreground">
            {(userRole === "usuario" || userRole === "colaborador") && "Gestiona tus solicitudes de soporte técnico"}
            {userRole === "soportista" && "Panel de gestión de tickets asignados"}
            {userRole === "supervisor" && "Panel de administración y supervisión"}
          </p>
          {userRole && userRole.toString().toLowerCase() === 'supervisor' && (
            <div className="mt-3">
              <Button disabled={sendingReport} onClick={async () => {
                // send report
                setSendingReport(true)
                try {
                  const resp = await fetch(`${API_URL}/dashboard/send-report`, {
                    method: 'POST',
                    headers: {
                      ...getAuthHeaders(),
                      'Content-Type': 'application/json'
                    },
                  })
                  if (resp.ok) {
                    toast({ title: 'Reporte enviado', description: 'El reporte se envió por correo correctamente.' })
                  } else {
                    let msg = ''
                    try { msg = await resp.text() } catch (e) { msg = String(e) }
                    toast({ title: 'Error enviando reporte', description: msg || `Status ${resp.status}` })
                  }
                } catch (err: any) {
                  toast({ title: 'Error enviando reporte', description: err?.message || String(err) })
                } finally {
                  setSendingReport(false)
                }
              }}>
                <Mail className="mr-2 h-4 w-4" />
                {sendingReport ? <span className="inline-flex items-center"><Spinner className="h-4 w-4 mr-2" />Enviando...</span> : 'Enviar Reporte por Correo'}
              </Button>
            </div>
          )}
        </div>

        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {stats.map((stat, index) => (
            <Card key={index} className="cursor-pointer hover:shadow-lg hover:border-primary/50 transition-all">
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">{stat.title}</CardTitle>
                <stat.icon className={`h-5 w-5 ${stat.color}`} />
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold">{stat.value}</div>
              </CardContent>
            </Card>
          ))}
        </div>

        {!(userRole === "usuario" || userRole === "colaborador") && (
          <div className="grid gap-4 md:grid-cols-2">
            <Card className="hover:shadow-lg transition-shadow">
              <CardHeader>
                <CardTitle>Tickets por Mes</CardTitle>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={ticketsByMonth}>
                    <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                    <XAxis dataKey="month" className="text-muted-foreground" />
                    <YAxis className="text-muted-foreground" />
                    <Tooltip content={<CustomTooltip />} cursor={{ fill: "rgba(99, 102, 241, 0.05)" }} />
                    <Bar dataKey="tickets" fill="#6366f1" radius={[8, 8, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            <Card className="hover:shadow-lg transition-shadow">
              <CardHeader>
                <CardTitle>Distribución por Tipo</CardTitle>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={300}>
                  <PieChart>
                    <Pie
                      data={ticketsByType}
                      cx="50%"
                      cy="50%"
                      labelLine={false}
                      label={({ name, percent = 0 }: any) => `${name} ${(percent * 100).toFixed(0)}%`}
                      outerRadius={100}
                      fill="#8884d8"
                      dataKey="value"
                      stroke="hsl(var(--background))"
                      strokeWidth={2}
                    >
                      {ticketsByType.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip content={<CustomTooltip />} />
                  </PieChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </div>
        )}

        {(userRole === "usuario" || userRole === "colaborador") && (
          <Card>
            <CardHeader>
              <CardTitle>Mis Últimos Tickets</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {(tickets || []).slice(0, 3).map((ticket: any) => (
                  <div
                    key={ticket.id}
                    className="flex items-center justify-between p-4 border rounded-lg cursor-pointer hover:bg-accent/50 transition-colors"
                  >
                    <div>
                      <p className="font-medium">
                        {ticket.id} - {ticket.title || ticket.asunto}
                      </p>
                      <p className="text-sm text-muted-foreground">Prioridad: {(ticket.category || ticket.categoria || ticket.priority) || '—'}</p>
                    </div>
                    <span
                      className={`px-3 py-1 rounded-full text-xs font-medium ${
                        (ticket.status || ticket.estado) === 'FINALIZADO' || (ticket.status || ticket.estado) === 'Finalizado'
                          ? "bg-green-500/10 text-green-500"
                          : (ticket.status || ticket.estado) === 'EN_PROGRESO' || (ticket.status || ticket.estado) === 'En Proceso'
                            ? "bg-yellow-500/10 text-yellow-500"
                            : "bg-blue-500/10 text-blue-500"
                      }`}
                    >
                      {mapBackendStatusToLabel(ticket.status || ticket.estado)}
                    </span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}
        </div>
      </DashboardLayout>
  )
}
