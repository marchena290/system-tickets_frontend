# Documento del proyecto — Verificación de requerimientos

Fecha: 2025-11-28
Repositorio: `ticket-management-system`

Propósito: mapear los requerimientos del proyecto final con el estado actual de la implementación, evidencias en el código, brechas y acciones recomendadas.

---

## Resumen ejecutivo
La aplicación es una SPA Next.js (App Router) con UI basada en componentes Radix/Tailwind y gráficos con `recharts`. El frontend está mayormente implementado: login, navegación por roles, CRUD de tickets (cliente), vistas para usuarios, tickets, usuarios y reportes (parcial). Las llamadas al backend se hacen mediante servicios en `lib/api/*` y usan `localStorage` para el `access_token` y `userRole`.

Falta: validación/guardias sólidas en backend (no incluido en este repo), algunas piezas UX/AC (solicitar acceso, envío de notificaciones por correo/WhatsApp) y pulir accesibilidad.

---

## Mapeo de requerimientos (requerimiento -> estado + evidencia)

1. El proyecto final se realizará de manera individual.
- Estado: Documental (debe confirmarse con el profesor). No aplica al código.

2. Lenguaje / Aplicación web.
- Estado: Cumplido. Implementado en TypeScript + Next.js (app router).
- Evidencia: `package.json`, `app/`, `components/`.

3. Exposición en clase.
- Estado: Procedimental (fuera del repo).

4. Conexión a base de datos.
- Estado: Parcial. Frontend ya se comunica con una API mediante `NEXT_PUBLIC_API_URL` (ver `lib/api/config.ts`).
- Evidencia: `lib/api/config.ts`, `lib/api/tickets.ts`, `lib/api/users.ts`.
- Observación: la base de datos y la lógica del servidor (NestJS) no forman parte del repositorio actual del frontend. Asegurar la existencia del backend y migraciones.

5. Pantalla principal de login con logo.
- Estado: Parcial/Implementada en frontend.
- Evidencia: `app/page.tsx` y componentes de autenticación (buscar `auth` en `lib/api`). (Nota: revisar UI del login si requiere logo personalizado.)

6. Definir perfiles de acceso.
- Estado: Cumplido en frontend.
- Evidencia: `types/api.ts` enum `RolUsuario` y `components/layout/dashboard-layout.tsx` (navegación filtrada por `userRole`).

7. Control de permisos.
- Estado: Parcial. Control de permisos en UI (mostrar/ocultar enlaces y acciones) existe; seguridad real debe aplicarse en backend.
- Evidencia: condicionantes `userRole` en `app/tickets/page.tsx`, `app/dashboard/page.tsx`, `app/reports/page.tsx`.
- Acción recomendada: implementar guardias/roles en el backend (DELETE/UPDATE endpoints, reports endpoints).

8. Requisitos funcionales (agregar, editar, eliminar tareas/tickets).
- Estado: Parcialmente implementado.
- Evidencia: `TicketsService` en `lib/api/tickets.ts` (GET/POST/PATCH/DELETE), UI en `app/tickets/*` y `app/tickets/new/page.tsx`.
- Observación: la persistencia depende del backend y su correcto mapeo. Verificar endpoints `TICKETS`.

9. Documento formal del desarrollo.
- Estado: Este archivo cubre la entrega documental inicial. Se puede expandir con arquitecturas, ERD y guía de despliegue.

10. Módulos básicos (control permisos, roles, ingreso ticket, solución, seguimiento, búsqueda, informes, repositorio de tickets finalizados, envío avances por correo/WhatsApp).
- Estado:
  - Control de permisos / roles: UI implementada; backend pendiente.
  - Ingreso de ticket: implementado (form, subida de imagen soporte en UI — revisar soporte exacto de file upload en `TicketsService`).
  - Solución del ticket & seguimiento: la pantalla de ticket tiene seguimiento (`tracking`) en `types/api.ts` y UI básica en `app/tickets/[id]/page.tsx` (verificar).
  - Búsqueda de ticket: filtros en `app/tickets/page.tsx` implementados.
  - Informes: `app/reports/page.tsx` implementado en UI; endpoints `lib/api/reports.ts` preparados. Backend responde 403 para roles no permitidos — esto es control de permisos.
  - Repositorio de tickets finalizados: UI muestra tickets finalizados en bitácora (el ticket se mueve a histórico — UI agrupa por estado). Confirmar lógica de archivado en backend.
  - Envío de avances por correo/WhatsApp: No implementado. Requiere backend (servicio SMTP / API de WhatsApp) y lógica para enviar notificaciones.

11. Consola de administración y consola de visualización de usuarios.
- Estado: Parcial. `app/users` y `components/layout/dashboard-layout.tsx` ofrecen vistas para administración (usuarios, roles) — algunas acciones de edición/eliminar implementadas en frontend. Backend requerido para persistencia.

12. Extensiones (módulos adicionales permitidos).
- Estado: N/A — el proyecto permite añadir más módulos.

13. Exposición final.
- Estado: Procedimental.

14. Entrega de documento + software.
- Estado: Este documento puede servir como parte de la entrega; el software está en el repo frontend. Falta integrar con backend si el profesor solicita la app completa.

---

## Requisitos por rol (implementación actual en frontend)

- Usuario (`usuario`, `colaborador` en UI):
  - Puede crear tickets (`/tickets/new`).
  - Ver sus tickets y su historial (`/tickets`, filtros aplicados).
  - Ver la información del ticket: usuario solicitante, fecha de creación, departamento y soportista asignado (o texto “Sin asignar”).
  - Ver estado y prioridad, y consultar el historial/seguimiento (comentarios realizados por soportistas u otros participantes).
  - Agregar seguimientos / comentarios desde la UI.
  - No puede cambiar el estado ni la prioridad del ticket desde la interfaz: las acciones de gestión (cambio de estado/prioridad) deben reservarse a `soportista` y `supervisor` y, además, forzarse en el backend. Esto evita elevación de privilegios mediante llamadas directas a la API.
  - No puede eliminar tickets; la acción de eliminación debe reservarse a `supervisor` (y reforzarse en el backend mediante guardias de rol).
  - Evidencia en el código: `app/tickets/page.tsx`, `app/tickets/[id]/page.tsx` (verificar contenido del detalle). Si la UI muestra selects/acciones para `colaborador`, es considerado un comportamiento provisional y debe corregirse o bien reforzarse en el backend.

- Soportista (`soportista`):
  - Puede ver todos los tickets (UI muestra ticket list y filtros).
  - Puede reclamar/gestionar tickets (botón `Reclamar`, asignar, cambiar estado) — comprobado en UI `TicketsService.claim` y botones.
  - Puede agregar seguimientos (tracking) — UI existe para agregar seguimientos si el endpoint está implementado.

- Supervisor (`supervisor`):
  - Superusuario: asigna roles, mantiene usuarios, mantiene soportistas.
  - Tiene acceso a reportes (`/reports`) — UI y endpoints preparados.
  - Puede eliminar tickets (current UI allows supervisor; see note below).

Observación de permisos UI: actualmente el botón `Eliminar` se muestra para `soportista` y `supervisor` (se ocultaba para `usuario` y `colaborador`). Se puede ajustar para que sólo `supervisor` elimine (se recomienda además forzar guard en backend).

---

## Riesgos y brechas principales

- Seguridad en backend: la UI protege acciones pero la seguridad real debe aplicarse en backend. Si no hay guardias/roles, usuarios podrían invocar endpoints directamente.
- Notificaciones (correo/WhatsApp): no implementadas.
- File uploads: verificar que `TicketsService` soporte upload multipart/form-data y que el backend almacene imágenes.
- Archivado vs borrado: el UI mueve tickets finalizados a estadística/bitácora, pero hay que asegurar que el backend no borre registros y mantenga historial.
- Accesibilidad: se aplicó un fix pragmático al diálogo (blur activo). Se recomienda `inert` polyfill o focus-trap.

---

## Acciones recomendadas (priorizadas)

1. Seguridad (alta prioridad)
- Implementar guardias/roles en backend (NestJS) para endpoints críticos:
  - `DELETE /tickets/:id` → sólo `SUPERVISOR`.
  - `PATCH /tickets/:id` (cambios de estado) → `SOPORTISTA` y `SUPERVISOR` según políticas.
  - `/reports/*` endpoints → `SUPERVISOR` (o roles adicionales si se decide).
- Entregar cambios de backend como PR y pruebas de integración (Postman collection).

2. Confirmación de file uploads (media)
- Verificar `TicketsService.create` y endpoints del backend para almacenamiento de imágenes.

3. Notificaciones (media)
- Añadir un servicio backend que envíe correo (SMTP) y/o WhatsApp (API) cuando se agrega un seguimiento o cambia el estado.

4. UX: "Solicitar acceso" en pantalla 403
- Añadir botón que cree un ticket o envíe notificación al admin para solicitar rol.

5. Accesibilidad (baja/medium)
- Reemplazar blur pragmático por `inert` polyfill o por un focus trap más robusto en `components/ui/dialog.tsx`.

6. Documentación y entrega (alta prioridad)
- Completar este documento con: ERD, diagramas de arquitectura (frontend-backend-db), guide de despliegue y manual de usuario.

---

## Checklist de aceptación (propuesta)
- [ ] Frontend: Login + roles funcionando localmente.
- [ ] Frontend: Crear/Editar/Ver tickets + historial.
- [ ] Backend: Endpoints protegidos por roles (DELETE, PATCH, REPORTS).
- [ ] Base de datos: persistencia y bitácora de tickets finalizados.
- [ ] Notificaciones: correo o WhatsApp cuando hay seguimientos.
- [ ] Tests: pruebas básicas (unit/integration) o colección Postman.
- [ ] Documento final con ERD, arquitecturas y guía de despliegue.

---

## Instrucciones rápidas para probar localmente (PowerShell)

1) Instalar dependencias (usa `pnpm` o `npm` según prefieras):

```powershell
npm install
# o
pnpm install
```

2) Definir la variable de entorno para apuntar a tu API (ejemplo local):

```powershell
$env:NEXT_PUBLIC_API_URL = 'http://localhost:3000'
```

3) Ejecutar la app en modo desarrollo:

```powershell
npm run dev
# o
pnpm dev
```

4) Probar roles en DevTools (Console):

```powershell
localStorage.setItem('access_token','TU_TOKEN')
localStorage.setItem('userRole','SUPERVISOR' ) # o 'SOPORTISTA','COLABORADOR','USUARIO'
localStorage.setItem('userName','Nombre Prueba')
# luego recargar la app
```

5) Revisar que `/reports` sólo sea accesible con `SUPERVISOR`.

---

## Tareas que puedo aplicar ahora si quieres
- Generar un PR que cambie la visibilidad del botón `Eliminar` para que solo `supervisor` lo vea (frontend) — recomendación: además parchear backend.
- Crear la funcionalidad "Solicitar acceso" en la tarjeta 403 (frontend) que crea un ticket automáticamente.
- Preparar el parche sugerido para backend (controladores NestJS) si pegas el código del backend o me das acceso al repo.
- Mejorar accesibilidad del diálogo usando `inert` polyfill y refactor del `Dialog`.

---

Si quieres, agrego ERD y un README de despliegue con pasos detallados y scripts de prueba. ¿Qué deseas que haga ahora (aplicar cambios frontend, preparar backend patch, añadir ERD/README, o generar issues/tickets pendientes)?
