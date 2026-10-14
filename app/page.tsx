"use client"

import type React from "react"
import { useState } from "react"
import { useRouter } from "next/navigation"
import {
  ArrowRight,
  BriefcaseBusiness,
  Headphones,
  Headset,
  LockKeyhole,
  Loader2,
  Mail,
  ShieldCheck,
} from "lucide-react"
import { AuthService } from "@/lib/api/auth"
import { useToast } from "@/hooks/use-toast"

type DemoAccount = {
  id: "colaborador" | "soportista" | "supervisor"
  label: string
  email: string
  password: string
  icon: typeof BriefcaseBusiness
}

const demoAccounts: DemoAccount[] = [
  {
    id: "colaborador",
    label: "Colaborador",
    email: process.env.NEXT_PUBLIC_DEMO_COLABORADOR_EMAIL || "",
    password: process.env.NEXT_PUBLIC_DEMO_COLABORADOR_PASS || "",
    icon: BriefcaseBusiness,
  },
  {
    id: "soportista",
    label: "Soportista",
    email: process.env.NEXT_PUBLIC_DEMO_SOPORTISTA_EMAIL || "",
    password: process.env.NEXT_PUBLIC_DEMO_SOPORTISTA_PASS || "",
    icon: Headphones,
  },
  {
    id: "supervisor",
    label: "Supervisor",
    email: process.env.NEXT_PUBLIC_DEMO_SUPERVISOR_EMAIL || "",
    password: process.env.NEXT_PUBLIC_DEMO_SUPERVISOR_PASS || "",
    icon: ShieldCheck,
  },
].filter((account) => account.email && account.password)

const isDemoModeEnabled = process.env.NEXT_PUBLIC_DEMO_MODE === "true"

export default function LoginPage() {
  const router = useRouter()
  const { toast } = useToast()
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [isLoading, setIsLoading] = useState(false)

  const handleLogin = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setIsLoading(true)

    try {
      const result = await AuthService.login({ email, password })
      const roleName = (result?.user?.rol?.name || result?.user?.rol?.nombre || "").toString().toUpperCase()

      toast({
        title: "Inicio de sesión exitoso",
        description: "Redirigiendo...",
      })

      router.push(roleName === "CLIENTE" ? "/tickets" : "/dashboard")
    } catch (error) {
      console.error("[LoginPage] Login error:", error)
      toast({
        title: "No se pudo iniciar sesión",
        description: error instanceof Error ? error.message : "Verifica tus credenciales e inténtalo nuevamente.",
        variant: "destructive",
      })
    } finally {
      setIsLoading(false)
    }
  }

  const fillDemoAccount = (account: DemoAccount) => {
    if (isLoading) return
    setEmail(account.email)
    setPassword(account.password)
  }

  return (
    <main className="relative min-h-screen overflow-hidden bg-[#090b12] text-slate-100">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(59,130,246,0.16),transparent_34%),radial-gradient(circle_at_bottom_left,rgba(14,165,233,0.10),transparent_32%)]" />
      <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_right,rgba(148,163,184,0.04)_1px,transparent_1px),linear-gradient(to_bottom,rgba(148,163,184,0.04)_1px,transparent_1px)] bg-[size:48px_48px] [mask-image:radial-gradient(ellipse_at_center,black_35%,transparent_80%)]" />

      <div className="relative mx-auto flex min-h-screen w-full max-w-7xl items-center justify-center px-5 py-10 sm:px-8">
        <div className="grid w-full max-w-5xl overflow-hidden rounded-3xl border border-white/10 bg-white/[0.03] shadow-2xl shadow-black/30 backdrop-blur-xl lg:grid-cols-[1.05fr_0.95fr]">
          <section className="hidden flex-col justify-between border-r border-white/10 p-10 lg:flex xl:p-14">
            <div>
              <div className="mb-10 flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-blue-500/15 text-blue-300 ring-1 ring-blue-400/25">
                  <Headset className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-sm font-semibold tracking-wide text-white">Sistema TI</p>
                  <p className="text-xs text-slate-400">Soporte técnico corporativo</p>
                </div>
              </div>
              <p                             className="mb-5 max-w-md text-sm font-medium uppercase tracking-[0.22em] text-blue-300/80">
                Centro de operaciones
              </p>
              <h1 className="max-w-lg text-4xl font-semibold leading-tight tracking-tight text-white xl:text-5xl">
                Todo el soporte de tu organización, en un solo lugar.
              </h1>
              <p className="mt-6 max-w-md text-base leading-7 text-slate-400">
                Gestiona solicitudes, asignaciones y seguimiento con una experiencia clara para cada equipo.
              </p>
            </div>
            <div className="flex items-center gap-3 text-sm text-slate-400">
              <ShieldCheck className="h-4 w-4 text-emerald-400" />
              Acceso protegido para usuarios autorizados
            </div>
          </section>

          <section className="p-6 sm:p-10 xl:p-14">
            <div className="mb-8 flex items-center gap-3 lg:hidden">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-500/15 text-blue-300 ring-1 ring-blue-400/25">
                <Headset className="h-5 w-5" />
              </div>
              <div>
                <p className="text-sm font-semibold text-white">Sistema TI</p>
                <p className="text-xs text-slate-400">Soporte técnico corporativo</p>
              </div>
            </div>

            <div className="mb-8">
              <p className="mb-3 text-sm font-medium text-blue-300">Bienvenido de nuevo</p>
              <h2 className="text-3xl font-semibold tracking-tight text-white">Inicia sesión</h2>
              <p className="mt-2 text-sm leading-6 text-slate-400">Ingresa tus datos para continuar al portal.</p>
            </div>

            <form onSubmit={handleLogin} className="space-y-5">
              <div className="space-y-2">
                <label htmlFor="email" className="text-sm font-medium text-slate-200">
                  Correo electrónico
                </label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
                  <input
                    id="email"
                    type="email"
                    placeholder="nombre@empresa.com"
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    required
                    disabled={isLoading}
                    autoComplete="email"
                    className="h-12 w-full rounded-xl border border-white/10 bg-white/[0.04] pl-11 pr-4 text-sm text-white outline-none transition placeholder:text-slate-600 focus:border-blue-400/60 focus:ring-2 focus:ring-blue-400/20 disabled:cursor-not-allowed disabled:opacity-60"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <label htmlFor="password" className="text-sm font-medium text-slate-200">
                  Contraseña
                </label>
                <div className="relative">
                  <LockKeyhole className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
                  <input
                    id="password"
                    type="password"
                    placeholder="Ingresa tu contraseña"
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    required
                    disabled={isLoading}
                    autoComplete="current-password"
                    className="h-12 w-full rounded-xl border border-white/10 bg-white/[0.04] pl-11 pr-4 text-sm text-white outline-none transition placeholder:text-slate-600 focus:border-blue-400/60 focus:ring-2 focus:ring-blue-400/20 disabled:cursor-not-allowed disabled:opacity-60"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={isLoading}
                className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-blue-500 px-4 text-sm font-semibold text-white shadow-lg shadow-blue-500/20 transition hover:bg-blue-400 focus:outline-none focus:ring-2 focus:ring-blue-300/60 focus:ring-offset-2 focus:ring-offset-[#10131d] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Verificando acceso...
                  </>
                ) : (
                  <>
                    Continuar
                    <ArrowRight className="h-4 w-4" />
                  </>
                )}
              </button>
            </form>

            {isDemoModeEnabled && demoAccounts.length > 0 && (
              <div className="mt-8 border-t border-white/10 pt-6">
                <div className="mb-3 flex items-center justify-between gap-3">
                  <p className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-400">Acceso rápido</p>
                  <span className="rounded-full border border-amber-300/20 bg-amber-300/10 px-2.5 py-1 text-[10px] font-medium text-amber-200">
                    Modo demo
                  </span>
                </div>
                <div className="grid gap-2 sm:grid-cols-3">
                  {demoAccounts.map((account) => {
                    const Icon = account.icon
                    return (
                      <button
                        key={account.id}
                        type="button"
                        onClick={() => fillDemoAccount(account)}
                        disabled={isLoading}
                        className="flex items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/[0.03] px-3 py-3 text-xs font-medium text-slate-300 transition hover:border-blue-300/40 hover:bg-blue-400/10 hover:text-white focus:outline-none focus:ring-2 focus:ring-blue-400/40 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        <Icon className="h-4 w-4 text-blue-300" />
                        {account.label}
                      </button>
                    )
                  })}
                </div>
              </div>
            )}

            <p className="mt-8 text-center text-xs text-slate-500">
              Si tienes problemas para acceder, contacta al equipo de soporte.
            </p>
          </section>
        </div>
      </div>
    </main>
  )
}
