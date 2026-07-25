"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import DashboardLayout from "@/components/layout/dashboard-layout"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import {
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend,
} from "recharts"
import { TrendingUp, Clock, CheckCircle2, Users } from "lucide-react"
import { ReportsService } from "@/lib/api/reports"
import { formatSecondsToTime } from "@/lib/utils/formatTime"
import { TicketsService } from "@/lib/api/tickets"
import ReportControls from "@/components/reports/ReportControls"

const monthlyData = [
  { month: "Ene", tickets: 65, resolved: 58 },
  { month: "Feb", tickets: 78, resolved: 72 },
  { month: "Mar", tickets: 90, resolved: 85 },
  { month: "Abr", tickets: 81, resolved: 78 },
  { month: "May", tickets: 95, resolved: 88 },
  { month: "Jun", tickets: 88, resolved: 82 },
]

const typeData = [
  { name: "Redes", value: 45, color: "#6366f1" },
  { name: "Software", value: 78, color: "#8b5cf6" },
  { name: "Hardware", value: 32, color: "#ec4899" },
]

const priorityData = [
  { name: "Alta", value: 28, color: "#ef4444" },
  { name: "Media", value: 67, color: "#eab308" },
  { name: "Baja", value: 60, color: "#22c55e" },
]

const supporterPerformance = [
  { name: "Carlos Méndez", resolved: 45, pending: 8 },
  { name: "Laura Jiménez", resolved: 38, pending: 12 },
  { name: "Roberto Sánchez", resolved: 42, pending: 6 },
  { name: "Ana Vargas", resolved: 35, pending: 10 },
  { name: "Diego Mora", resolved: 40, pending: 9 },
]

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

const SupporterLegend = ({ payload }: any) => {
  if (!payload?.length) return null

  return (
    <div className="mt-3 flex items-center justify-center gap-6 text-sm">
      {payload.map((entry: any) => (
        <div key={entry.value} className="flex items-center gap-2">
          <span className="h-3 w-3 rounded-sm" style={{ backgroundColor: entry.color }} />
          <span className="text-muted-foreground">{entry.value}</span>
        </div>
      ))}
    </div>
  )
}

export default function ReportsPage() {
  const router = useRouter()
  const [userRole, setUserRole] = useState("")
  const [summary, setSummary] = useState<any | null>(null)
  const [permissionDenied, setPermissionDenied] = useState(false)
  const [monthlyData, setMonthlyData] = useState<any[]>([])
  const [typeData, setTypeData] = useState<any[]>([])
  const [priorityData, setPriorityData] = useState<any[]>([])
  const [supporterPerformance, setSupporterPerformance] = useState<any[]>([])

  useEffect(() => {
    const role = localStorage.getItem("userRole")
    const normalized = role ? role.toLowerCase() : ""

    // Solo supervisors pueden ver la página de reportes.
    if (!normalized || normalized !== "supervisor") {
      router.push("/dashboard")
      return
    }

    setUserRole(normalized)
    const fetchReports = async () => {
      try {
        const s = await ReportsService.getSummary()
        setSummary(s)
      } catch (e: any) {
        // If backend returns 403 -> user is authenticated but forbidden
        if (e && e.status === 403) {
          console.warn('No tienes permisos para ver los reportes (403)')
          setPermissionDenied(true)
        } else {
          console.warn("No se pudo obtener summary:", e)
        }
      }

      try {
        const tickets = await TicketsService.getAll()
        // monthlyData
        const monthsMap: Record<string, any> = {}
        tickets.forEach((tk: any) => {
          const d = new Date(tk.fechaCreacion || tk.createdAt || tk.date)
          if (isNaN(d.getTime())) return
          const key = d.toLocaleString("es-ES", { month: "short", year: "numeric" })
          monthsMap[key] = monthsMap[key] || { month: key, tickets: 0, resolved: 0 }
          monthsMap[key].tickets += 1
          const status = (tk.status || tk.estado || "").toString().toUpperCase()
          if (status === "FINALIZADO") monthsMap[key].resolved += 1
        })
        setMonthlyData(Object.values(monthsMap))

        // typeData
        const typeMap: Record<string, number> = {}
        tickets.forEach((tk: any) => {
          const tp = (tk.type || tk.tipo || "Desconocido").toString()
          typeMap[tp] = (typeMap[tp] || 0) + 1
        })
        setTypeData(Object.keys(typeMap).map((k, i) => ({ name: k, value: typeMap[k], color: ["#6366f1", "#8b5cf6", "#ec4899"][i % 3] })))

        // priorityData
        const priMap: Record<string, number> = {}
        tickets.forEach((tk: any) => {
          const p = ((tk.category || tk.categoria || tk.priority) || "").toString()
          const label = p.toLowerCase().includes("alta") ? "Alta" : p.toLowerCase().includes("media") ? "Media" : p.toLowerCase().includes("baja") ? "Baja" : (p || "Otro")
          priMap[label] = (priMap[label] || 0) + 1
        })
        setPriorityData(Object.keys(priMap).map((k) => ({ name: k, value: priMap[k], color: k === 'Alta' ? '#ef4444' : k === 'Media' ? '#eab308' : '#22c55e' })))

        // supporterPerformance from reports endpoint
        try {
          const supp = await ReportsService.getTicketsBySoportista()
          setSupporterPerformance(
            supp.map((s: any) => ({
              // Usar las claves proporcionadas por el backend y convertir a números
              name: s.soportistaName,
              resolved: Number(s.resolvedTickets || 0),
              pending: Number(s.openTickets || 0),
            }))
          )
        } catch (e: any) {
          if (e && e.status === 403) {
            console.warn('No tienes permisos para ver datos por soportista (403)')
            setPermissionDenied(true)
          } else {
            // fallback: derive from tickets
            // (existing fallback behavior follows)
            const spMap: Record<string, any> = {}
            tickets.forEach((tk: any) => {
              const sup = tk.assignedTo?.nombreCompleto || tk.assignedTo?.email || 'Sin asignar'
              spMap[sup] = spMap[sup] || { name: sup, resolved: 0, pending: 0 }
              const s = (tk.status || tk.estado || '').toString().toUpperCase()
              if (s === 'FINALIZADO') spMap[sup].resolved += 1
              else spMap[sup].pending += 1
            })
            setSupporterPerformance(Object.values(spMap))
          }
        }
      } catch (e) {
        console.error('Error cargando tickets para reportes:', e)
      }
    }

    fetchReports()
  }, [router])

  

  return (
    <DashboardLayout requiredRoles={["supervisor"]}>
      <div className="space-y-6">
        {permissionDenied && (
          <div>
            <div className="mb-4">
              <div className="rounded-md bg-yellow-50 p-4">
                <div className="flex">
                  <div className="shrink-0">
                    <svg className="h-5 w-5 text-yellow-400" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                      <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.68-1.36 3.445 0l5.518 9.809c.75 1.333-.213 2.992-1.722 2.992H4.46c-1.51 0-2.472-1.659-1.722-2.992L8.257 3.1zM9 7a1 1 0 10-2 0v3a1 1 0 001 1h.01A1 1 0 0010 10V7zm.75 7a1.25 1.25 0 11-2.5 0 1.25 1.25 0 012.5 0z" clipRule="evenodd" />
                    </svg>
                  </div>
                  <div className="ml-3">
                    <h3 className="text-sm font-medium text-yellow-800">Acceso denegado</h3>
                    <div className="mt-2 text-sm text-yellow-700">
                      No tienes permisos para ver los reportes. Si crees que deberías tener acceso, contacta al administrador.
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
        <div className="mb-6">
          <h1 className="text-3xl font-bold">Reportes y Estadísticas</h1>
          <p className="text-muted-foreground">Análisis detallado del desempeño del sistema de tickets</p>
        </div>
        <ReportControls />

        {/* Metrics header and static summary cards removed - use <ReportControls /> for metrics */}

        <div className="grid gap-6 md:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>Tickets Mensuales</CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={300}>
                <LineChart data={monthlyData}>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                  <XAxis dataKey="month" className="text-muted-foreground" />
                  <YAxis className="text-muted-foreground" />
                  <Tooltip
                    content={<CustomTooltip />}
                    cursor={{
                      fill: "transparent",
                      stroke: "hsl(var(--primary))",
                      strokeWidth: 1,
                      strokeDasharray: "3 3",
                    }}
                  />
                  <Legend />
                  <Line
                    type="monotone"
                    dataKey="tickets"
                    stroke="#6366f1"
                    strokeWidth={3}
                    name="Creados"
                    dot={{ fill: "#6366f1", r: 5, strokeWidth: 2, stroke: "#fff" }}
                    activeDot={{ r: 7, strokeWidth: 2, stroke: "#fff" }}
                  />
                  <Line
                    type="monotone"
                    dataKey="resolved"
                    stroke="#22c55e"
                    strokeWidth={3}
                    name="Resueltos"
                    dot={{ fill: "#22c55e", r: 5, strokeWidth: 2, stroke: "#fff" }}
                    activeDot={{ r: 7, strokeWidth: 2, stroke: "#fff" }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Distribución por Tipo</CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={300}>
                <PieChart>
                  <Pie
                    data={typeData}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    label={({ name, percent = 0 }) => `${name} ${(percent * 100).toFixed(0)}%`}
                    outerRadius={100}
                    fill="#8884d8"
                    dataKey="value"
                    stroke="hsl(var(--background))"
                    strokeWidth={2}
                  >
                    {typeData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip content={<CustomTooltip />} />
                </PieChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Distribución por Prioridad</CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={priorityData}>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                  <XAxis dataKey="name" className="text-muted-foreground" />
                  <YAxis className="text-muted-foreground" />
                  <Tooltip content={<CustomTooltip />} cursor={{ fill: "rgba(99, 102, 241, 0.05)" }} />
                  <Bar dataKey="value" radius={[8, 8, 0, 0]}>
                    {priorityData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Desempeño de Soportistas</CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={supporterPerformance} layout="vertical" margin={{ top: 8, right: 16, left: 8, bottom: 8 }}>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                  <XAxis type="number" className="text-muted-foreground" />
                  <YAxis dataKey="name" type="category" className="text-muted-foreground" width={120} tickMargin={8} />
                  <Tooltip content={<CustomTooltip />} cursor={{ fill: "rgba(99, 102, 241, 0.05)" }} />
                  <Legend content={<SupporterLegend />} />
                  <Bar dataKey="resolved" fill="#22c55e" name="Resueltos" radius={[0, 4, 4, 0]} barSize={28} />
                  <Bar dataKey="pending" fill="#eab308" name="Pendientes" radius={[0, 4, 4, 0]} barSize={28} />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </div>
      </div>
    </DashboardLayout>
  )
}
