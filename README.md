# Ticket Management System

<p align="center">
  <img src="https://img.shields.io/badge/Next.js-16-black?style=for-the-badge&logo=nextdotjs" alt="Next.js" />
  <img src="https://img.shields.io/badge/TypeScript-5-blue?style=for-the-badge&logo=typescript" alt="TypeScript" />
  <img src="https://img.shields.io/badge/Tailwind_CSS-4-38B2AC?style=for-the-badge&logo=tailwindcss" alt="Tailwind CSS" />
  <img src="https://img.shields.io/badge/Vitest-tested-6E9F18?style=for-the-badge&logo=vitest" alt="Vitest" />
</p>

<p align="center">
  Plataforma web para gestión de tickets con control por roles, panel administrativo, seguimiento y reportes.
</p>

<p align="center">
  <a href="#-características">Características</a> ·
  <a href="#-stack-tecnológico">Stack</a> ·
  <a href="#-instalación">Instalación</a> ·
  <a href="#-scripts">Scripts</a> ·
  <a href="#-estructura">Estructura</a>
</p>

---

## Vista general

Este proyecto es una aplicación **frontend** desarrollada con Next.js App Router para administrar tickets de soporte. Forma parte de un sistema completo de mesa de ayuda que incluye un backend NestJS robusto.

El frontend organiza la experiencia según el rol del usuario (usuario, colaborador, soportista y supervisor) y consume una API externa configurada mediante la variable `NEXT_PUBLIC_API_URL`.

La interfaz incluye autenticación, navegación protegida por rol, creación y consulta de tickets, administración de usuarios y una sección de reportes con gráficos.

## Características

- Inicio de sesión con persistencia de sesión en `localStorage`.
- Navegación adaptada por rol.
- Creación, listado, detalle y seguimiento de tickets.
- Gestión de usuarios desde panel administrativo.
- Reportes con métricas y gráficos interactivos.
- Diseño moderno con componentes reutilizables y modo visual consistente.
- Consumo de API mediante servicios centralizados en `lib/api`.

## Stack tecnológico

### Frontend (este repositorio)

- **Next.js** 16 (App Router)
- **React** 19
- **TypeScript**
- **Tailwind CSS** 4
- **Radix UI** (componentes accesibles)
- **Recharts** (gráficos)
- **React Hook Form** + **Zod** (formularios validados)
- **Vitest** (testing)

### Backend (repositorio separado)

- **NestJS** 11
- **TypeScript**
- **PostgreSQL** 14+
- **TypeORM**
- **JWT + Passport** (autenticación)
- **Nodemailer** (envío de reportes)

### Arquitetura general

```
┌─────────────────────────────┐
│   Frontend (Next.js)        │
│  - UI / Roles / Reportes    │
└──────────────┬──────────────┘
               │ HTTP/JSON
               │ NEXT_PUBLIC_API_URL
               ▼
┌─────────────────────────────┐
│   Backend (NestJS)          │
│  - Auth / CRUD / Reports    │
│  - PostgreSQL + TypeORM     │
└─────────────────────────────┘
```

## Roles del sistema

| Rol | Acceso principal |
| --- | --- |
| Usuario | Crear tickets, ver sus solicitudes y seguimiento |
| Colaborador | Consultar y seguir tickets según permisos definidos |
| Soportista | Gestionar tickets, reclamar, actualizar y hacer seguimiento |
| Supervisor | Administrar usuarios, ver reportes y controlar operaciones críticas |

## Instalación

### Requisitos

- Node.js 18 o superior
- pnpm recomendado
- Backend de la API disponible y configurado

### Pasos

```bash
git clone <tu-repositorio>
cd ticket-management-system
pnpm install
```

## Variables de entorno

El proyecto requiere la URL del backend para consumir los servicios.

```bash
NEXT_PUBLIC_API_URL=http://localhost:4200
```

Ajusta la URL según dónde esté alojado tu backend (host y puerto). Define este valor en `.env.local`.

## Scripts

```bash
pnpm dev      # Levanta el entorno de desarrollo
pnpm build    # Compila la aplicación para producción
pnpm start    # Ejecuta la app compilada
pnpm lint     # Ejecuta ESLint
pnpm test     # Ejecuta Vitest
```

## Estructura

```text
app/
components/
context/
hooks/
lib/
public/
styles/
tests/
types/
```

## Módulos principales

### Frontend

- `app/page.tsx`: pantalla de login.
- `app/tickets`: listado, carga y detalle de tickets.
- `app/users`: administración de usuarios.
- `app/reports`: panel de métricas y gráficos.
- `components/layout/dashboard-layout.tsx`: layout principal con navegación por rol.
- `lib/api/*`: servicios que consumen endpoints del backend:
  - `auth.ts` → POST /auth/login, POST /auth/register
  - `tickets.ts` → GET/POST/PATCH/DELETE /tickets
  - `users.ts` → GET/POST/PATCH /users
  - `reports.ts` → GET /reports/tickets/*
  - `tracking.ts` → GET/POST /tracking/ticket/*

### Backend (módulos disponibles)

- **Auth**: autenticación con JWT, roles y permisos
- **Users**: CRUD de usuarios
- **Tickets**: creación, gestión y estado de tickets
- **Tracking**: historial inmutable de cambios por ticket
- **Reports**: reportes filtrables, métricas y exportación por correo
- **Dashboard**: métricas consolidadas del sistema

## Notas técnicas

- Este frontend consume un backend NestJS que debe estar corriendo en paralelo (puerto 4200 por defecto).
- La seguridad se refuerza tanto en UI como en backend (Guards de NestJS, validación de roles, JWT).
- Los tokens JWT se persisten en `localStorage` del navegador y se envían en cada petición con `Authorization: Bearer {token}`.
- El backend maneja validaciones finales, reglas de negocio y acceso a la base de datos PostgreSQL.
- Algunos endpoints del backend incluyen lógica de envío de reportes por correo (Nodemailer).

## Pruebas

El proyecto incluye pruebas con Vitest para utilidades de dominio y cálculo de métricas.

```bash
pnpm test
```

## Capturas

Si quieres dejarlo más atractivo en GitHub, puedes agregar capturas en esta sección:

```md
![Dashboard](./public/dashboard-preview.png)
![Tickets](./public/tickets-preview.png)
```

## Estado del proyecto

- **Frontend**: desarrollado durante noviembre de 2025, completado y publicado en GitHub.
- **Backend**: finalizado en noviembre de 2025 (repositorio separado).
- **Integración**: ambos están listos para trabajar en conjunto.
- **Auditoría**: se revisaron variables de entorno, secretos y archivos sensibles antes de publicar.

## Licencia

Uso académico / personal. Ajusta esta sección si vas a publicarlo con otra licencia.