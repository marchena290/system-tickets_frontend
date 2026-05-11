"use client"

import type React from "react"

import { useState, useEffect } from "react"
import { useRouter, usePathname } from "next/navigation"
import { Button } from "@/components/ui/button"
import { LayoutDashboard, Ticket, Users, BarChart3, LogOut, Menu, X, Headset, Sun, Moon, ArrowLeft } from "lucide-react"

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter()
  const pathname = usePathname()
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [userRole, setUserRole] = useState("")
  const [userName, setUserName] = useState("")
  const [isDark, setIsDark] = useState(true)

  useEffect(() => {
    const role = localStorage.getItem("userRole")
    const name = localStorage.getItem("userName")
    // Normalize role to lowercase so it matches the navigation roles
    if (role) setUserRole(role.toLowerCase())

    if (name) {
      setUserName(name)
    } else {
      // Try to parse full user object if present
      const userStr = localStorage.getItem("user")
      if (userStr) {
        try {
          const user = JSON.parse(userStr)
          setUserName(user.nombreCompleto || user.nombre || "")
        } catch (e) {
          setUserName("")
        }
      }
    }

    const theme = localStorage.getItem("theme") || "dark"
    setIsDark(theme === "dark")
    document.documentElement.classList.toggle("dark", theme === "dark")
  }, [])

  const toggleTheme = () => {
    const newTheme = isDark ? "light" : "dark"
    setIsDark(!isDark)
    localStorage.setItem("theme", newTheme)
    document.documentElement.classList.toggle("dark", newTheme === "dark")
  }

  const handleLogout = () => {
    localStorage.removeItem("userRole")
    localStorage.removeItem("userName")
    router.push("/")
  }

  const navigation = [
    { name: "Dashboard", href: "/dashboard", icon: LayoutDashboard, roles: ["usuario", "colaborador", "soportista", "supervisor"] },
    { name: "Tickets", href: "/tickets", icon: Ticket, roles: ["usuario", "colaborador", "soportista", "supervisor"] },
    { name: "Usuarios", href: "/users", icon: Users, roles: ["supervisor"] },
    { name: "Reportes", href: "/reports", icon: BarChart3, roles: ["supervisor"] },
  ]

  const filteredNavigation = navigation.filter((item) => item.roles.includes(userRole))

  return (
    <div className="min-h-screen bg-background">
      {/* Mobile sidebar backdrop */}
      {sidebarOpen && (
        <div className="fixed inset-0 bg-black/50 z-40 lg:hidden" onClick={() => setSidebarOpen(false)} />
      )}

      {/* Sidebar */}
      <aside
        className={`
        fixed top-0 left-0 z-50 h-full w-64 bg-sidebar border-r border-sidebar-border
        transform transition-transform duration-200 ease-in-out
        ${sidebarOpen ? "translate-x-0" : "-translate-x-full"}
        lg:translate-x-0
      `}
      >
        <div className="flex flex-col h-full">
          {/* Logo */}
          <div className="flex items-center gap-3 p-6 border-b border-sidebar-border">
            <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center">
              <Headset className="h-6 w-6 text-primary" />
            </div>
            <div>
              <h1 className="font-bold text-lg text-sidebar-foreground">Sistema TI</h1>
              <p className="text-xs text-sidebar-foreground/60">Soporte Técnico</p>
            </div>
          </div>

          {/* Optional back button (placed outside main content for pages that need it) */}
          {pathname && pathname.startsWith("/tickets/new") && (
            <div className="p-4 border-b border-sidebar-border">
              <Button
                variant="ghost"
                className="w-full justify-start cursor-pointer hover:bg-sidebar-accent text-sidebar-foreground"
                onClick={() => router.back()}
              >
                <ArrowLeft className="h-5 w-5 mr-3" />
                Volver
              </Button>
            </div>
          )}

          {/* Navigation */}
          <nav className="flex-1 p-4 space-y-2">
            {filteredNavigation.map((item) => {
              const isActive = pathname === item.href
              return (
                <Button
                  key={item.name}
                  variant={isActive ? "secondary" : "ghost"}
                  className="w-full justify-start cursor-pointer hover:bg-sidebar-accent text-sidebar-foreground"
                  onClick={() => {
                    router.push(item.href)
                    setSidebarOpen(false)
                  }}
                >
                  <item.icon className="h-5 w-5 mr-3" />
                  {item.name}
                </Button>
              )
            })}
          </nav>

          {/* User info */}
          <div className="p-4 border-t border-sidebar-border space-y-3">
            <Button
              variant="outline"
              className="w-full bg-transparent cursor-pointer hover:bg-sidebar-accent text-sidebar-foreground"
              onClick={toggleTheme}
            >
              {isDark ? <Sun className="h-4 w-4 mr-2" /> : <Moon className="h-4 w-4 mr-2" />}
              {isDark ? "Modo Claro" : "Modo Oscuro"}
            </Button>

            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center">
                <span className="text-sm font-medium text-primary">
                  {userName
                    .split(" ")
                    .map((n) => n[0])
                    .join("")}
                </span>
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium truncate text-sidebar-foreground">{userName}</p>
                <p className="text-xs text-sidebar-foreground/60 capitalize">{userRole}</p>
              </div>
            </div>
            <Button
              variant="outline"
              className="w-full bg-transparent cursor-pointer hover:bg-sidebar-accent text-sidebar-foreground"
              onClick={handleLogout}
            >
              <LogOut className="h-4 w-4 mr-2" />
              Cerrar Sesión
            </Button>
          </div>
        </div>
      </aside>

      {/* Main content */}
      <div className="lg:pl-64">
        {/* Mobile header */}
        <header className="sticky top-0 z-30 flex items-center gap-4 px-4 py-3 bg-card border-b border-border lg:hidden">
          <Button variant="ghost" size="sm" className="cursor-pointer" onClick={() => setSidebarOpen(!sidebarOpen)}>
            {sidebarOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </Button>
          <div className="flex items-center gap-2">
            <Headset className="h-5 w-5 text-primary" />
            <span className="font-semibold">Sistema TI</span>
          </div>
          <Button variant="ghost" size="sm" className="ml-auto cursor-pointer" onClick={toggleTheme}>
            {isDark ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
          </Button>
        </header>

        {/* Page content */}
        <main className="p-6">{children}</main>
      </div>
    </div>
  )
}
