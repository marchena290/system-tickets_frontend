export enum TipoTicket {
  REDES = "REDES",
  SOFTWARE = "SOFTWARE",
  HARDWARE = "HARDWARE",
}

export enum EstadoTicket {
  ABIERTO = "ABIERTO",
  EN_REVISION = "EN_REVISION",
  EN_PROGRESO = "EN_PROGRESO",
  FINALIZADO = "FINALIZADO",
}

export enum CategoriaTicket {
  BAJA = "BAJA",
  MEDIA = "MEDIA",
  ALTA = "ALTA",
}

export enum RolUsuario {
  COLABORADOR = "COLABORADOR",
  SOPORTISTA = "SOPORTISTA",
  SUPERVISOR = "SUPERVISOR",
}

export interface User {
  id: number
  email: string
  nombreCompleto: string
  cedula: string
  departamento: string
  contacto: string
  rol: {
    id: number
    nombre: RolUsuario
  }
  createdAt: string
}

export interface Ticket {
  id: number
  asunto: string
  descripcion: string
  tipo: TipoTicket
  estado: EstadoTicket
  categoria: CategoriaTicket
  creador: User
  soportista?: User
  createdAt: string
  updatedAt: string
  trackings?: Tracking[]
}

export interface Tracking {
  id: number
  comentario: string
  estadoAnterior?: EstadoTicket
  estadoNuevo: EstadoTicket
  usuario: User
  ticket: Ticket
  createdAt: string
}

export interface LoginResponse {
  access_token: string
  user: User
}

export interface RegisterDto {
  email: string
  password: string
  nombreCompleto: string
  cedula: string
  departamento: string
  contacto: string
  rol: RolUsuario
}

export interface LoginDto {
  email: string
  password: string
}

export interface DashboardMetrics {
  ticketsAbiertos: number
  ticketsEnProceso: number
  ticketsFinalizados: number
  totalTickets: number
  soportistasActivos: number
  resueltosEsteMes: number
  tiempoPromedioResolucion: string | number
}

export interface CreateTicketDto {
  // English keys (preferred):
  title?: string
  description?: string
  type?: TipoTicket
  category?: CategoriaTicket
  // Optional evidence URLs (filenames or public URLs) to associate at creation
  evidenceUrl?: string[]

  // Requester object expected by backend (nested)
  requester?: {
    name: string
    email: string
    cedula?: string
    department?: string
  }

  // Spanish keys kept optional for backward compatibility (avoid breaking older callers)
  asunto?: string
  descripcion?: string
  tipo?: TipoTicket
  categoria?: CategoriaTicket
}

export interface UpdateTicketDto {
  asunto?: string
  descripcion?: string
  tipo?: TipoTicket
  estado?: EstadoTicket
  categoria?: CategoriaTicket
  soportistaId?: number
}

export interface CreateTrackingDto {
  ticketId: number
  comentario: string
  estadoNuevo: EstadoTicket
}

export interface ReportTicketsByStatus {
  estado: EstadoTicket
  cantidad: number
}

export interface ReportTicketsByUser {
  usuario: string
  cantidad: number
}

export interface ReportSummary {
  totalTickets: number
  ticketsPorEstado: Record<EstadoTicket, number>
  ticketsPorTipo: Record<TipoTicket, number>
  ticketsPorCategoria: Record<CategoriaTicket, number>
}
