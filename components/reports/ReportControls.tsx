"use client"

import React, { useEffect, useState } from "react"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter, DialogClose } from "@/components/ui/dialog"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { formatSecondsToTime } from "@/lib/utils/formatTime"
import { API_URL, getAuthHeaders, API_ENDPOINTS } from "@/lib/api/config"
import { useToast } from "@/hooks/use-toast"

type ReportMetrics = {
  ticketsAbiertos: number
  ticketsEnProceso: number
  ticketsFinalizados: number
  totalTickets?: number
  tiempoPromedioResolucion?: number
  [k: string]: any
}

export default function ReportControls() {
  const { toast } = useToast()
  const [reportMetrics, setReportMetrics] = useState<ReportMetrics | null>(null)
  const [loadingSend, setLoadingSend] = useState(false)
  const [loadingMetrics, setLoadingMetrics] = useState(false)
  const [isSupervisor, setIsSupervisor] = useState(false)
  const [isConfirmModalOpen, setIsConfirmModalOpen] = useState(false)

  useEffect(() => {
    try {
      const raw = localStorage.getItem("user") || ''
      const u = raw ? JSON.parse(raw) : null
      const roleName = (u?.rol?.name || u?.rol?.nombre || u?.role || "").toString().toUpperCase()
      setIsSupervisor(roleName === "SUPERVISOR")
    } catch (e) {
      setIsSupervisor(false)
    }
  }, [])

  useEffect(() => {
    const loadMetrics = async () => {
      setLoadingMetrics(true)
      try {
        const res = await fetch(`${API_URL}${API_ENDPOINTS.REPORTS_SUMMARY}`, {
          method: "GET",
          headers: getAuthHeaders(),
        })
        if (!res.ok) throw new Error(`Status ${res.status}`)
        const body = await res.json()
        // backend nests key metrics inside `metricsPeriodo`
        const mp = (body && body.metricsPeriodo) ? body.metricsPeriodo : body

        // map and normalize common field names, convert hours->seconds if needed
        const mapped: ReportMetrics = {
          // tickets abiertos (try multiple possible names)
          ticketsAbiertos: mp.ticketsAbiertos ?? mp.ticketsAbiertosActuales ?? mp.tickets_abiertos ?? mp.tickets_open ?? mp.openTickets ?? 0,
          // tickets en proceso
          ticketsEnProceso: mp.ticketsEnProceso ?? mp.tickets_en_proceso ?? mp.inProgress ?? mp.tickets_in_progress ?? 0,
          // tickets finalizados
          ticketsFinalizados: mp.ticketsFinalizados ?? mp.ticketsCerrados ?? mp.tickets_cerrados ?? mp.closedTickets ?? mp.resolvedTickets ?? 0,
          // total tickets
          totalTickets: mp.totalTickets ?? mp.total ?? mp.count ?? body.totalTickets ?? undefined,
          // attempt to resolve avg time: backend may return seconds or hours
          tiempoPromedioResolucion: (() => {
            if (mp.tiempoPromedio != null) return mp.tiempoPromedio // assume seconds
            if (mp.tiempoPromedioCierreHoras != null) return Number(mp.tiempoPromedioCierreHoras) * 3600 // convert hours->seconds
            if (mp.averageTimeHours != null) return Number(mp.averageTimeHours) * 3600
            if (mp.averageTime != null) return Number(mp.averageTime)
            return undefined
          })(),
          // keep original payload for other fallbacks if needed
          ...body,
        }

        setReportMetrics(mapped)
      } catch (err) {
        console.error("Error cargando métricas de reportes:", err)
        toast({ title: "Error", description: "No se pudieron cargar las métricas", variant: "destructive" })
      } finally {
        setLoadingMetrics(false)
      }
    }

    loadMetrics()
  }, [toast])

  const handleSendReport = async () => {
    // open confirmation modal instead of using window.confirm
    setIsConfirmModalOpen(true)
  }

  const handleConfirmSend = async () => {
    setIsConfirmModalOpen(false)
    setLoadingSend(true)
    try {
      const res = await fetch(`${API_URL}/reports/send-email`, {
        method: "POST",
        headers: getAuthHeaders(),
      })
      if (res.ok) {
        toast({ title: "Enviado", description: "Reporte de tickets enviado al equipo de gestión por correo." })
      } else {
        console.error("send-email failed", res.status)
        toast({ title: "Error", description: "No se pudo enviar el reporte", variant: "destructive" })
      }
    } catch (err) {
      console.error("Error enviando reporte:", err)
      toast({ title: "Error", description: "No se pudo enviar el reporte", variant: "destructive" })
    } finally {
      setLoadingSend(false)
    }
  }

  const tOpen = reportMetrics?.ticketsAbiertos ?? 0
  const tClosed = reportMetrics?.ticketsFinalizados ?? 0
  const tInProgress = reportMetrics?.ticketsEnProceso ?? 0
  const avgTimeRaw = reportMetrics?.tiempoPromedioResolucion ?? reportMetrics?.tiempoPromedio ?? reportMetrics?.averageTime ?? reportMetrics?.tiempo_promedio

  const formatAvgTime = (v: any) => {
    if (v == null) return "--"
    if (typeof v === "number") return formatSecondsToTime(v)
    // try parse numeric string
    const n = Number(v)
    if (!isNaN(n)) return formatSecondsToTime(n)
    return String(v)
  }

  return (
    <div className="mb-6">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="border border-red-500 bg-red-50">
          <CardHeader>
            <CardTitle className="text-red-700">Tickets Abiertos</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-700">{tOpen ?? "--"}</div>
            <div className="text-sm text-red-600 mt-1">Actualmente abiertos</div>
          </CardContent>
        </Card>

        <Card className="border border-green-500 bg-green-50">
          <CardHeader>
            <CardTitle className="text-green-700">Tickets Finalizados</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-700">{tClosed ?? "--"}</div>
            <div className="text-sm text-green-600 mt-1">Total finalizados</div>
          </CardContent>
        </Card>

        <Card className="border border-blue-500 bg-blue-50">
          <CardHeader>
            <CardTitle className="text-blue-700">En Proceso</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-blue-700">{tInProgress}</div>
            <div className="text-sm text-blue-600 mt-1">En proceso</div>
          </CardContent>
        </Card>

        <Card className="border border-gray-400 bg-gray-50">
          <CardHeader>
            <CardTitle className="text-gray-800">Tiempo Promedio</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-gray-800">{formatAvgTime(avgTimeRaw)}</div>
            <div className="text-sm text-muted-foreground mt-1">Tiempo promedio de resolución</div>
          </CardContent>
        </Card>
      </div>
      {/* Confirmation dialog */}
      <Dialog open={isConfirmModalOpen} onOpenChange={setIsConfirmModalOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Confirmar envío</DialogTitle>
            <DialogDescription>¿Confirmar envío del Reporte de Gestión?</DialogDescription>
          </DialogHeader>
          <div className="mt-4 flex justify-end gap-2">
            <Button variant="outline" onClick={() => setIsConfirmModalOpen(false)}>
              Cancelar
            </Button>
            <Button onClick={handleConfirmSend}>
              Confirmar Envío
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
