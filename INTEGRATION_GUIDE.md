# Guía de Integración con Backend NestJS

Este frontend está completamente integrado con el backend de NestJS ubicado en:
https://github.com/marchena290/system-tickets_backend.git

## Configuración

### 1. Configurar Backend

\`\`\`bash
# Clonar el repositorio del backend
git clone https://github.com/marchena290/system-tickets_backend.git
cd system-tickets_backend

# Instalar dependencias
npm install

# Configurar variables de entorno
cp .env.example .env
# Editar .env con tus credenciales de PostgreSQL

# Crear base de datos PostgreSQL
createdb system_tickets

# Iniciar el backend
npm run start:dev
\`\`\`

El backend correrá en: `http://localhost:3000`

### 2. Configurar Frontend

\`\`\`bash
# Descargar el ZIP del frontend
# Extraer y entrar a la carpeta

# Instalar dependencias
npm install

# Configurar variables de entorno
cp .env.example .env.local

# Editar .env.local:
NEXT_PUBLIC_API_URL=http://localhost:3000
\`\`\`

### 3. Iniciar Frontend

\`\`\`bash
npm run dev
\`\`\`

El frontend correrá en: `http://localhost:3001` (o el puerto que Next.js asigne)

## Usuarios de Prueba

El backend incluye usuarios seed automáticos:

- **Colaborador:** juan.perez@empresa.com / 123456
- **Soportista:** carlos.lopez@empresa.com / 123456
- **Supervisor:** supervisor@empresa.com / 123456

## Arquitectura

### Backend (NestJS - Puerto 3000)
- `/auth/login` - Iniciar sesión (POST)
- `/auth/register` - Registrar usuario (POST)
- `/tickets` - CRUD de tickets (GET, POST, PATCH, DELETE)
- `/tracking` - Seguimiento de tickets (GET, POST)
- `/reports/*` - Reportes y estadísticas (GET)

### Frontend (Next.js - Puerto 3001)
- `/` - Página de login
- `/dashboard` - Dashboard según rol
- `/tickets` - Lista de tickets
- `/tickets/new` - Crear ticket
- `/tickets/[id]` - Ver detalles de ticket
- `/users` - Gestión de usuarios (solo supervisor)
- `/reports` - Reportes (solo supervisor)

## Servicios de API

El frontend incluye servicios TypeScript para comunicarse con el backend:

- **AuthService** (`lib/api/auth.service.ts`) - Autenticación
- **TicketsService** (`lib/api/tickets.service.ts`) - Gestión de tickets
- **TrackingService** (`lib/api/tracking.service.ts`) - Seguimientos
- **ReportsService** (`lib/api/reports.service.ts`) - Reportes

## Tipos TypeScript

Todos los tipos están sincronizados con los DTOs del backend en `types/api.ts`:

- User, Ticket, Tracking
- Enums: TipoTicket, EstadoTicket, CategoriaTicket, RolUsuario
- DTOs para crear y actualizar entidades

## Autenticación

El sistema usa JWT:

1. Login → Backend devuelve `access_token`
2. Token guardado en `localStorage`
3. Todas las peticiones incluyen: `Authorization: Bearer {token}`
4. Token se valida en el backend con Guards de NestJS

## CORS

El backend debe tener CORS habilitado para el frontend. En `main.ts` del backend:

\`\`\`typescript
app.enableCors({
  origin: ['http://localhost:3001', 'http://localhost:3000'],
  credentials: true,
});
\`\`\`

## Troubleshooting

### Error de conexión al backend
- Verificar que el backend esté corriendo en el puerto 3000
- Verificar CORS en el backend
- Revisar la variable `NEXT_PUBLIC_API_URL` en `.env.local`

### Error 401 Unauthorized
- El token JWT expiró o es inválido
- Cerrar sesión y volver a iniciar

### No aparecen datos
- Verificar que el seeder del backend se ejecutó correctamente
- Revisar logs del backend para ver errores
- Abrir Network tab en DevTools del navegador

## Producción

Para desplegar a producción:

1. **Backend:** Desplegar en Render, Railway, o Heroku
2. **Frontend:** Desplegar en Vercel
3. Actualizar `NEXT_PUBLIC_API_URL` con la URL del backend en producción
4. Configurar CORS en el backend con la URL del frontend en producción
