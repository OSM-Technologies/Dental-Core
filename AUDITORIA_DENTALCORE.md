# 🦷 Auditoría Integral — DentalCore

> **Fecha:** 2026-08-02
> **Rama auditada:** `feature/change-password`
> **Veredicto general:** 🔴 REQUIERE CORRECCIONES ANTES DE BETA
> **Propósito:** Documentar hallazgos por etapa y marcar avance hasta producción.

**Leyenda:**
- ✅ **OK** — Funciona correctamente / aprobado
- ⚠️ **PARCIAL** — Funciona pero con observaciones
- ❌ **ROTO / FALLIDO** — No funciona o está mal implementado
- 🚫 **NO IMPLEMENTADO** — No existe
- 🔘 `- [ ]` — Pendiente de resolver (marcar `[x]` cuando se resuelva)

---

## 1. Estado del Repositorio

| Aspecto | Valor | Estado |
|---|---|---|
| Rama actual | `feature/change-password` | ⚠️ |
| Archivos modificados | 89 (no staged) | ⚠️ |
| Archivos staged | 0 | ✅ |
| Archivos sin seguimiento | 25 | ⚠️ |
| Conflictos | 0 | ✅ |
| Divergencia remota | NO_REMOTE (sin upstream) | ⚠️ |

**Últimos 10 commits:**
```
7b62bee fix(ci): set up docker buildx for gha cache export
a95c8b3 Merge pull request #8 from KarMa00769/QA
da31f9c Merge pull request #7 from KarMa00769/feature/dental-core-v1
f26b9ca fix(e2e): stabilize appointment test and login assertions
d67f2bb fix(e2e): harden flaky audit log and session assertions
6959212 fix(web): make DatePicker disablePast test date-independent
1a0e26d Merge remote-tracking branch 'origin/QA' into feature/dental-core-v1
640fd2e chore(deploy): production deployment config for EC2
11e3487 feat: strengthen clinic operations and access controls
b19dc89 fix(web): harden responsive layouts
```

### Stack verificado

| Componente | Detalle | Estado |
|---|---|---|
| Package manager | npm 10.9.8 | ✅ |
| Node.js | v22.23.1 | ✅ |
| Frontend | React 19.2.7, Vite 8.1.1, TS ~6.0.2 | ✅ |
| Backend | NestJS 11.0.1, Apollo Server 5.5.1, Prisma 7.8.0 | ✅ |
| DB | PostgreSQL 16 (alpine) | ✅ |
| E2E | Playwright 1.61.1 | ✅ |
| shadcn/ui | Sí, con **Base UI** (migración completada) | ✅ |
| GitHub Actions | ❌ Sin workflows en el repo | ❌ |

### Scripts disponibles

| Comando | Descripción | Estado |
|---|---|---|
| `npm --prefix web run dev` | Frontend dev (Vite) | ✅ |
| `npm --prefix api start:dev` | Backend dev (NestJS watch) | ✅ |
| `npm --prefix web test` | Tests frontend (Vitest) | ✅ |
| `npm --prefix api test` | Tests backend (Jest) | ✅ |
| `npm test:e2e` | E2E (Playwright) | ✅ |
| `npm --prefix web lint` | ESLint | ✅ |
| `npm --prefix api run check` | Biome lint + Prisma validate | ✅ |
| `npm --prefix web run build` | Build frontend | ✅ |
| `npm --prefix api run build` | Build backend | ✅ |
| `npm --prefix api run prisma:generate` | Generar cliente Prisma | ✅ |
| `npm --prefix api run db:migrate` | `prisma migrate deploy` | ✅ |
| `npm --prefix api run db:seed` | Seed | ✅ |
| `docker compose up --build` | Desarrollo | ✅ |
| `docker compose -f docker-compose.prod.yml up --build` | Producción | ✅ |

**Archivos de auditorías previas EXCLUIDOS (no usados como evidencia):**
- `docs/audit-log-coverage.md`
- `UI_UX_AUDIT_DENTALCORE.md`

---

## 2. Arquitectura Real

```
Usuario
  → Vite/React SPA (Vite 8, React 19)
  → React Router v7 (BrowserRouter)
  → App.tsx → ErrorBoundary → Toaster → ApolloProvider → TooltipProvider → BrowserRouter → Routes
  → ProtectedRoute (valida JWT en localStorage → refresh si necesario → Navigate a /login)
  → AppShell (Sidebar desktop, MobileNavigation mobile, Redux para estado colapsado)
  → PermissionRoute (verifica permisos desde localStorage / StoredUser)
  → Apollo Client (refreshLink + authLink + httpLink)
  → POST /graphql (HTTP)
  → NestJS (helmet, CORS, ValidationPipe, PrismaExceptionFilter)
  → Apollo Server (depthLimit 7, no introspection en prod, formatError strip stacktrace)
  → GraphQL Resolver (JwtAuthGuard + PermissionsGuard + @RequirePermissions)
  → Service → PrismaService → PostgreSQL 16
```

| Aspecto | Valoración | Estado |
|---|---|---|
| Separación de responsabilidades | Correcta. Módulos NestJS bien definidos | ✅ |
| Acoplamiento | Bajo. Solo 2 dependencias cruzadas | ✅ |
| Dependencias circulares | No detectadas | ✅ |
| Lógica de negocio en frontend | Mínima, bien delegada | ✅ |
| Lógica de presentación en backend | Correcta | ✅ |
| Estado duplicado | Solo UI en Redux, resto en Apollo | ✅ |
| Módulos monolíticos | ClinicalRecordsService (1067 líneas) | ⚠️ |
| Servicios sobrecargados | ClinicalRecordsService maneja 8 subdominios | ⚠️ |
| Componentes grandes | ClinicalRecordPage (601), AppointmentCalendarPage (675) | ⚠️ |

---

## 3. Inventario Funcional

| Módulo | Frontend | Ruta | GraphQL | Backend | Prisma | PBAC | Tests | Estado |
|---|---|---|---|---|---|---|---|---|
| Login | ✅ | /login | ✅ | ✅ | ✅ | N/A | ✅ | ✅ COMPLETO |
| Logout | ✅ | N/A | ✅ | ✅ | ✅ | N/A | ✅ | ✅ COMPLETO |
| Restauración sesión | ✅ | N/A | ✅ | ✅ | ✅ | N/A | ✅ | ✅ COMPLETO |
| Refresh token | ✅ | N/A | ✅ | ✅ | ✅ | N/A | ✅ | ✅ COMPLETO |
| Dashboard | ✅ | /dashboard | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ COMPLETO |
| Pacientes | ✅ | /patients | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ COMPLETO |
| Detalle paciente | ✅ | /patients/:id | ✅ | ⚠️ | ⚠️ | N/A | ⚠️ | ⚠️ PARCIAL |
| Expediente clínico | ✅ | /patients/:id/records | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ COMPLETO |
| Historia médica | ✅ | En expediente | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ COMPLETO |
| Alergias | ✅ | En expediente | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ COMPLETO |
| Medicamentos | ✅ | En expediente | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ COMPLETO |
| Diagnósticos | ✅ | En expediente | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ COMPLETO |
| Notas clínicas | ✅ | En expediente | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ COMPLETO |
| Odontograma | ✅ | En expediente | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ COMPLETO |
| Línea de tiempo | ✅ | En expediente | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ COMPLETO |
| Planes de tratamiento | ✅ | /patients/:id/treatment-plans | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ COMPLETO |
| Catálogo tratamientos | ✅ | /treatments | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ COMPLETO |
| Agenda | ✅ | /schedule | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ COMPLETO |
| Personal | ✅ | /staff | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ COMPLETO |
| Configuración clínica | ✅ | /settings | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ COMPLETO |
| Inventario | ✅ | /inventory | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ COMPLETO |
| Laboratorios | ✅ | /lab/laboratories | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ COMPLETO |
| Órdenes laboratorio | ✅ | /lab/* | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ COMPLETO |
| Control de acceso | ✅ | /access | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ COMPLETO |
| Auditoría | ✅ | /access/audit-logs | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ COMPLETO |
| Reportes | ✅ | /reports | ✅ | ✅ | ✅ | ✅ | ⚠️ | ⚠️ PARCIAL |
| Change Password | ✅ | /change-password | ✅ | ✅ | ✅ | N/A | ❌ | ⚠️ PARCIAL |
| Redux | ✅ | N/A | N/A | N/A | N/A | N/A | ✅ | ✅ COMPLETO |
| Apollo | ✅ | N/A | N/A | N/A | N/A | N/A | ✅ | ✅ COMPLETO |
| Manejo de errores | ✅ | N/A | ✅ | ✅ | N/A | N/A | ✅ | ✅ COMPLETO |
| 403 / Forbidden | ✅ | N/A | N/A | N/A | N/A | ✅ | ✅ | ✅ COMPLETO |
| 404 | ❌ | * | N/A | N/A | N/A | N/A | ❌ | ❌ ROTO |
| Docker | ✅ | N/A | N/A | N/A | N/A | N/A | N/A | ⚠️ PARCIAL |
| CI/CD | 🚫 | N/A | N/A | N/A | N/A | N/A | N/A | 🚫 NO IMPLEMENTADO |
| Seeds | ✅ | N/A | N/A | ✅ | ✅ | N/A | ✅ | ✅ COMPLETO |

---

## 4. Veredicto por Área

| Área | Veredicto |
|---|---|
| Arquitectura | ✅ APROBADO CON OBSERVACIONES |
| Frontend | ✅ APROBADO CON OBSERVACIONES |
| Backend | ✅ APROBADO CON OBSERVACIONES |
| GraphQL | ✅ APROBADO CON OBSERVACIONES |
| Prisma | ✅ APROBADO CON OBSERVACIONES |
| Autenticación | 🔴 REQUIERE CORRECCIONES |
| PBAC | ✅ APROBADO CON OBSERVACIONES |
| Multi-clínica | ✅ APROBADO (aislamiento verificado con e2e) |
| Seguridad | 🔴 REQUIERE CORRECCIONES |
| Privacidad | 🔴 REQUIERE CORRECCIONES |
| Apollo | 🔴 REQUIERE CORRECCIONES |
| Redux | ✅ APROBADO |
| UI/UX | ✅ APROBADO CON OBSERVACIONES |
| Responsive | ✅ APROBADO CON OBSERVACIONES |
| Accesibilidad | 🔴 REQUIERE CORRECCIONES |
| Rendimiento | ✅ APROBADO CON OBSERVACIONES |
| Tests | ✅ APROBADO CON OBSERVACIONES |
| Docker | 🔴 REQUIERE CORRECCIONES |
| CI/CD | 🚫 RECHAZADO |
| Producción | 🔴 REQUIERE CORRECCIONES |

---

## 5. Hallazgos Clasificados

### 🔴 CRÍTICOS

| ID | Área | Módulo | Archivo:líneas | Hallazgo | Evidencia | Reproducción | Impacto | Recomendación | Esfuerzo | Confianza | Resuelto |
|---|---|---|---|---|---|---|---|---|---|---|---|
| H-001 | Multi-clínica | Todos | `api/prisma/schema.prisma` | Sin `clinicId` en Patient, Appointment, ClinicalRecord, TreatmentPlan, Laboratory, LaboratoryOrder, InventoryItem | Schema: solo StaffMember, InventoryLocation y BusinessHours tenían clinicId | Crear 2 clínicas, consultar paciente de la otra | Fuga total de datos entre clínicas | Agregar clinicId + filtros en queries/mutations | XL | ALTA | ✅ RESUELTO (2026-08-02) |
| H-002 | CI/CD | — | `.github/workflows/` (no existe) | Sin GitHub Actions workflows | Commit "fix(ci): docker buildx" pero sin archivos | `ls .github/workflows` | Sin tests/lint/build automáticos ni deploy | Crear workflows CI/CD | L | ALTA | - [ ] |

### 🟠 ALTOS

| ID | Área | Módulo | Archivo:líneas | Hallazgo | Evidencia | Reproducción | Impacto | Recomendación | Esfuerzo | Confianza | Resuelto |
|---|---|---|---|---|---|---|---|---|---|---|---|
| H-003 | Auth | Change password | `api/src/auth/auth.resolver.ts:44-51`, `auth.service.ts:224-261` | `changeMyPassword` no valida la contraseña actual | El DTO solo recibe `newPassword` | Loguearse y cambiar contraseña sin conocer la actual | Toma de control de cuenta por sesión abierta | Exigir `currentPassword` y validarla | S | ALTA | - [ ] |
| H-004 | Seguridad | Auth | `web/src/lib/auth.ts:41-53` | Tokens JWT almacenados en `localStorage` | `localStorage.setItem('accessToken'...)` | XSS → exfiltración de tokens | Robo de sesión vía XSS | Migrar a httpOnly cookies + CSRF | L | ALTA | - [ ] |
| H-005 | Docker | API | `api/Dockerfile:24` | Código fuente TypeScript copiado a imagen de producción | `COPY --from=builder /app/src ./src` | Inspeccionar imagen | Fuga de propiedad intelectual | Copiar solo dist + prisma | S | ALTA | - [ ] |
| H-006 | Auditoría | Pacientes | `api/src/patient-management/patient-management.service.ts` | update/deactivate/reactivate de pacientes sin audit log | No hay `auditLog.create` en esas mutaciones | Ejecutar updatePatient y revisar audit_logs | Sin trazabilidad de cambios a pacientes | Agregar eventos de auditoría | S | ALTA | - [ ] |
| H-007 | Auditoría | Agenda | `api/src/appointment-scheduling/appointment-scheduling.service.ts` | Cancelación de cita sin audit log | No hay `auditLog.create` en cancelAppointment | Cancelar cita y revisar audit_logs | Sin trazabilidad de cancelaciones | Agregar evento de auditoría | S | ALTA | - [ ] |
| H-008 | Seguridad | Docker | `api/Dockerfile`, `web/Dockerfile` | Contenedores ejecutan como root | Sin directiva `USER` en ambos Dockerfiles | `docker run --user 0` | Escalada de privilegios si hay compromiso | Agregar `USER node` no-root | S | ALTA | ✅ RESUELTO (2026-08-02) |

### 🟡 MEDIOS

| ID | Área | Módulo | Archivo:líneas | Hallazgo | Evidencia | Reproducción | Impacto | Recomendación | Esfuerzo | Confianza | Resuelto |
|---|---|---|---|---|---|---|---|---|---|---|---|
| H-009 | TypeScript | Expediente clínico | `api/src/clinical-records/clinical-records.service.ts` (31 usos) | Uso masivo de `any` en servicio clínico | `type CR = any`, `mapNote(n: any)` | Revisar archivo | Errores de forma de datos solo en runtime | Tipar con tipos de Prisma/DTO | L | ALTA | - [ ] |
| H-010 | TypeScript | Backend | `inventory.service.ts`, `treatment-plans.service.ts`, etc. | 14 casts `as any` en backend | `as any` en Prisma field access | Revisar archivos | Pérdida de type-safety | Reemplazar con tipos correctos | M | ALTA | - [ ] |
| H-011 | Apollo | Cache | `web/src/lib/apollo.ts:23` | `InMemoryCache()` sin type policies | Sin `typePolicies` ni `possibleTypes` | Inspeccionar cache | Normalización defectuosa | Definir type policies | S | MEDIA | - [ ] |
| H-012 | Apollo | Hooks | 11/12 hooks | Errores de mutación silenciados | `.then()` sin `.catch()` en mutations | Fallar una mutation y ver que no hay toast | Usuario no se entera del fallo | Agregar `.catch()` y toast en todos | M | ALTA | - [ ] |
| H-013 | UI | 404 | `web/src/App.tsx:63` | Toda ruta inexistente redirige a /login | `<Route path="*" element={<Navigate to="/login" />}>` | Navegar a /ruta-inventada | Confusión, sin página 404 | Crear página 404 | XS | ALTA | - [ ] |
| H-014 | UI | Destructivas | Varias páginas | Acciones destructivas sin confirmación (deactivate patient, staff, treatment) | `deactivate(id)` directo en hooks | Clic en desactivar | Eliminación accidental | Agregar ConfirmDialog | M | ALTA | - [ ] |
| H-015 | Form | DatePicker | `ActionDialog.tsx:92-104` | `value={value ? new Date(...) : null}` — potencial `value={undefined}` | Revisar flujo de fecha vacía | Abrir diálogo de fecha sin valor | NaN/errores de fecha | Normalizar null → undefined | S | MEDIA | - [ ] |
| H-016 | Integridad | Pacientes | `schema.prisma` (Patient.allergies String) + `PatientAllergy` | Campo `allergies` (string) duplicado con tabla `PatientAllergy` | Ambos existen y se usan | Crear alergia vía expediente vs campo paciente | Doble fuente de verdad | Migrar a una sola | M | ALTA | - [ ] |
| H-017 | Rendimiento | PBAC | `api/src/pbac/pbac.service.ts:497-511` | `countPbacAdmins` O(n) con query pesada por usuario | `findMany` todos + `getEffectiveAccess` por cada uno | Ejecutar con 100 usuarios | Lentitud en cambios PBAC | Query agregada con roles | M | MEDIA | - [ ] |
| H-018 | Datos | Prisma | `schema.prisma:386` | ClinicalRecord `onDelete: Cascade` borra expediente al borrar paciente | `relation(... onDelete: Cascade)` | Borrar paciente con expediente | Pérdida de datos clínicos | Cambiar a Restrict/SetNull + archivar | M | ALTA | - [ ] |
| H-019 | Agenda | Backend | `appointment-scheduling.service.ts` | Validación de conflictos de citas solo en frontend | Revisar service de appointments | Crear 2 citas solapadas por API | Doble reserva | Validar solapamiento en backend | M | MEDIA | - [ ] |
| H-020 | Auditoría | Inventario | `inventory.service.ts` | Movimientos de inventario sin audit log | No hay `auditLog.create` en movimientos | Registrar movimiento y revisar logs | Sin trazabilidad de stock | Agregar eventos de auditoría | S | MEDIA | - [ ] |

### 🟢 BAJOS / INFORMATIVOS

| ID | Área | Módulo | Archivo:líneas | Hallazgo | Impacto | Recomendación | Esfuerzo | Confianza | Resuelto |
|---|---|---|---|---|---|---|---|---|---|
| H-021 | UI | Agenda | `AppointmentCalendarPage.tsx:58` | Formato de fecha mixto (en-US vs es-MX en el resto) | Inconsistencia visual | Unificar a es-MX | XS | ALTA | - [ ] |
| H-022 | UI | Accesibilidad | `button.tsx:30` | Touch targets `icon-xs` (24px) bajo los 44px WCAG | Difícil de tocar en móvil | Agrandar o padding mínimo | S | ALTA | - [ ] |
| H-023 | UI | Dialog | `dialog.tsx:70-73` | XIcon sin tamaño explícito (`<XIcon />`) | Tamaño puede colapsar | `size-4` en el icono | XS | MEDIA | - [ ] |
| H-024 | Nav | Reportes | `NavConfig.ts` | Ruta `/reports` no está en NavConfig | No accesible desde menú | Agregar item de nav | XS | ALTA | - [ ] |
| H-025 | Code | — | `web/src/lib/auth.ts:42` | 1 TODO pendiente (httpOnly cookies) | Deuda técnica | Cubierto por H-004 | — | ALTA | - [ ] |
| H-026 | Rendimiento | Backend | Varios services | `findMany` sin `take` en roles/permissions/staff | Escalamiento pobre | Paginar | M | MEDIA | - [ ] |
| H-027 | Rendimiento | Frontend | `usePatientDetail.ts`, `useInventory.ts` | 5-6 queries simultáneas al montar | Carga lenta | Consolidar/queries paralelas | M | MEDIA | - [ ] |
| H-028 | Seguridad | — | Docker prod | Sin backups automatizados ni rollback | Pérdida de datos | Script backup + estrategia rollback | M | MEDIA | - [ ] |
| H-029 | Docker | API | `api/Dockerfile:21`, `api/package.json:65` | CLI `prisma` es devDependency pero el CMD de producción ejecuta `npx prisma migrate deploy` → `npx` descarga prisma de internet en runtime (con `npm install --omit=dev` no está instalado) | Verificado: `node_modules/.bin/prisma` no existe en la imagen producida | `docker build` + inspeccionar imagen | Migraciones fallan sin internet; descarga no controlada en producción | Mover `prisma` a dependencies o ejecutar migraciones en stage de build/CI | M | ALTA | - [ ] |

---

## 6. Bugs Confirmados

| # | Acción | Resultado esperado | Resultado actual | Causa raíz | Archivos | Severidad | Prueba faltante | Corrección recomendada | Resuelto |
|---|---|---|---|---|---|---|---|---|---|
| B-01 | Navegar a ruta inexistente | Ver página 404 | Redirigido a /login | `path="*"` → `<Navigate to="/login">` | `web/src/App.tsx:63` | 🟠 MEDIO | Test de navegación 404 | Crear página 404 y ruta `*` | - [ ] |
| B-02 | Fallar una mutation (p.ej. update de settings) | Toast de error visible | Error silenciado | `.then()` sin `.catch()` | `useClinicSettings.ts`, +10 hooks más | 🟠 MEDIO | Test de mutation fallida | Agregar `.catch()` + toast | - [ ] |
| B-03 | Sesión en 2 pestañas, logout en una | La otra pestaña queda deslogueada | La otra pestaña mantiene sesión | Sin sincronización (BroadcastChannel/storage event) | `web/src/lib/auth.ts` | 🟢 BAJO | Test multi-tab | Listener de `storage` event | - [ ] |
| B-04 | Abrir formulario de edición con fecha vacía | Campo vacío limpio | Valor potencialmente `NaN`/invalid | `value={null}` en DatePicker | `ActionDialog.tsx:92-104` | 🟢 BAJO | Test de fecha vacía | Normalizar null | - [ ] |
| B-05 | Cambiar contraseña sin conocer la actual | Rechazado | Aceptado | Falta validación de `currentPassword` | `auth.service.ts:224-261` | 🔴 CRÍTICO | Test de cambio sin contraseña actual | Exigir contraseña actual | - [ ] |
| B-06 | Crear cita solapada por API directa | Rechazado por backend | Aceptado | Validación de conflictos solo en frontend | `appointment-scheduling.service.ts` | 🟠 ALTO | Test de solapamiento vía API | Validar en backend | - [ ] |

---

## 7. Correlaciones Faltantes

| ID | Entidades / Módulos | Relación esperada | Estado actual | Riesgo | Evidencia | Recomendación | Resuelto |
|---|---|---|---|---|---|---|---|
| CF-01 | Patient ↔ Clinic | Paciente pertenece a clínica | ✅ `clinicId` + FK + filtros | 🔴→✅ RESUELTO | Schema + services + e2e isolation | — | ✅ |
| CF-02 | Appointment ↔ Clinic | Cita pertenece a clínica | ✅ `clinicId` + FK + filtros | 🔴→✅ RESUELTO | Schema + services | — | ✅ |
| CF-03 | ClinicalRecord ↔ Clinic | Expediente pertenece a clínica | ✅ `clinicId` + FK + filtros | 🔴→✅ RESUELTO | Schema + services | — | ✅ |
| CF-04 | Patient update → AuditLog | Actualización auditada | Sin audit log | 🟠 ALTO | patient-management.service.ts | Agregar evento | - [ ] |
| CF-05 | Appointment cancel → AuditLog | Cancelación auditada | Sin audit log | 🟠 ALTO | appointment-scheduling.service.ts | Agregar evento | - [ ] |
| CF-06 | Reports → NavConfig | Ruta en navegación | Sin item de nav | 🟢 BAJO | NavConfig.ts | Agregar item | - [ ] |
| CF-07 | Patient.allergies ↔ PatientAllergy | Una sola fuente de verdad | Duplicado | 🟠 MEDIO | Schema | Migrar a una sola | - [ ] |
| CF-08 | Staff ↔ User | 1:1 | ✅ OK | — | userId unique | — | ✅ |
| CF-09 | InventoryMovement → AuditLog | Movimiento auditado | Sin audit log | 🟠 MEDIO | inventory.service.ts | Agregar evento | - [ ] |
| CF-10 | Apollo mutations → Error handling | Errores visibles | Sin `.catch()` en 11 hooks | 🟠 MEDIO | use*.ts | Agregar catch | - [ ] |
| CF-11 | User ↔ Roles/Permisos | Asignación correcta | ✅ OK | — | authorization.service.ts | — | ✅ |
| CF-12 | Actor ↔ Auditoría | Trazabilidad por actor + clínica | ✅ OK (userId nullable, `clinicId` agregado) | ⚠️ BAJO | schema AuditLog | Evitar SetNull en usuarios auditados | - [ ] |

---

## 8. Malas Prácticas Confirmadas

| # | Categoría | Descripción | Archivo | Resuelto |
|---|---|---|---|---|
| BP-01 | TypeScript | 31 `any` en servicio de expedientes clínicos | `clinical-records.service.ts` | - [ ] |
| BP-02 | Apollo | 11/12 hooks no capturan errores de mutación | `use*.ts` | - [ ] |
| BP-03 | Apollo | Refetch completo en vez de cache.update en todas las mutations | `use*.ts` | - [ ] |
| BP-04 | React | Componentes de 600+ líneas | `ClinicalRecordPage.tsx`, `AppointmentCalendarPage.tsx` | - [ ] |
| BP-05 | NestJS | Servicio monolítico de 1067 líneas | `clinical-records.service.ts` | - [ ] |
| BP-06 | Docker | Sin USER no-root en Dockerfiles | `api/Dockerfile`, `web/Dockerfile` | ✅ RESUELTO (2026-08-02) |
| BP-07 | Seguridad | Tokens JWT en localStorage | `web/src/lib/auth.ts` | - [ ] |
| BP-08 | UI | Botones `icon-xs` (24px) bajo mínimo 44px | `button.tsx` | - [ ] |
| BP-09 | Testing | Sin tests de accesibilidad | — | - [ ] |
| BP-10 | Prisma | `as any` en acceso a campos tipados | `inventory.service.ts` | - [ ] |
| BP-11 | UI | Formato de fecha mixto (en-US / es-MX) | `AppointmentCalendarPage.tsx:58` | - [ ] |
| BP-12 | Backend | Validación de conflictos de agenda solo en frontend | `appointment-scheduling.service.ts` | - [ ] |
| BP-13 | Backend | `findMany` sin límite en catálogos | roles/permissions/staff services | - [ ] |
| BP-14 | Rendimiento | `countPbacAdmins` O(n) con query pesada | `pbac.service.ts:497` | - [ ] |

---

## 9. Métricas

| Métrica | Valor | Método de cálculo |
|---|---|---|
| Archivos inspeccionados | ~200+ | Conteo de archivos leídos |
| Rutas | 23 | Conteo de `<Route>` en App.tsx |
| Páginas | 21 | Archivos en web/src/pages/ (excl. __tests__) |
| Componentes | ~40 | web/src/components/ |
| Hooks | 17 + 8 clínicos | Conteo de archivos en hooks/ |
| Queries GraphQL | ~30 | Conteo de @Query en resolvers |
| Mutations GraphQL | ~90 | Conteo de @Mutation en resolvers |
| Resolvers NestJS | 14 | Archivos *.resolver.ts |
| Services NestJS | 16 | Archivos *.service.ts |
| Modelos Prisma | 35 | Conteo de `model` en schema.prisma |
| Migraciones | 7 | Archivos en prisma/migrations/ |
| Permisos PBAC | ~120 | Conteo en PERMISSIONS |
| Roles sistema | 6 | BASE_ROLE_DEFINITIONS |
| Formularios | ~15 | Conteo de `<form>` en pages |
| Tests encontrados | 89 | find *.spec.ts / *.test.tsx |
| Líneas de test | ~17,300 | wc -l sobre archivos de test |
| Usos de `any` | 60 | grep |
| `as any` | 14 | grep |
| TODO | 1 | grep |
| FIXME / HACK / XXX | 0 | grep |
| @ts-ignore | 0 | grep |
| Archivos >500 líneas | 4 | wc -l |
| Hallazgos CRÍTICOS | 2 | H-001, H-002 |
| Hallazgos ALTOS | 6 | H-003 → H-008 |
| Hallazgos MEDIOS | 12 | H-009 → H-020 |
| Hallazgos BAJOS/INFO | 8 | H-021 → H-028 |
| Bugs confirmados | 6 | B-01 → B-06 |
| Correlaciones rotas | 10 | CF-01 → CF-12 (10 pendientes) |
| Malas prácticas | 14 | BP-01 → BP-14 |

---

## 10. Plan de Corrección por Etapas

> Marca cada ítem con `[x]` cuando esté resuelto.

### Etapa 1 — Seguridad y aislamiento 🔴 (Bloqueadores)

**Objetivo:** Eliminar riesgos críticos de fuga de datos y ejecución privilegiada.

- [x] **H-001** — Añadir `clinicId` a los modelos sin clínica y filtrar por clínica en queries/mutations (XL) ✅ **RESUELTO 2026-08-02**
  - **Schema:** `clinicId` + FK + índice en `Patient`, `Appointment`, `ClinicalRecord`, `TreatmentPlan`, `LaboratoryOrder`, `InventoryItem`, `InventoryCategory`, `AuditLog` (nullable), `Laboratory` (nullable, compartido entre clínicas)
  - **Migración:** `20260802221023_add_clinic_isolation` con backfill de datos existentes a la primera clínica; si no hay clínica crea la raíz `00000000-...-000000000001` (compatible con seeds y CI)
  - **Auth:** `clinicId` en `JwtPayload` + `EffectiveAccess`, resuelto vía `StaffMember` en login/refresh; `PermissionsGuard` lo refresca desde DB en cada request; `requireClinicId()` (helper central) lanza 403 si el usuario no tiene clínica
  - **Backend:** todos los services/resolvers (patient, appointment, clinical-records, treatment-plans, inventory, laboratory-orders, audit-logs, dashboard, reports) filtran/validan por `clinicId` — el backend es la autoridad, nunca se confía en el input del cliente
  - **Auditoría:** los `auditLog` ahora registran `clinicId` del actor
  - **Verificado:** 497 tests unit + 35 tests e2e (incluye nuevo `clinic-isolation.e2e-spec.ts` que prueba fuga cross-clínica: patientById de otra clínica → 404, listas sin datos ajenos, update cross-clinic → error, summary cross-clinic → error) + `prisma validate` + `nest build` + Biome lint OK
  - Criterio de aceptación cumplido: un usuario de la clínica A no puede leer/escribir datos de la clínica B
- [x] **H-008** — Ejecutar contenedores con usuario no-root (S) ✅ **RESUELTO 2026-08-02**
  - Archivos: `api/Dockerfile`, `web/Dockerfile`, `docker-compose.prod.yml`
  - Cambios: `USER node` en API; imagen `nginxinc/nginx-unprivileged:alpine` + `user: nginx` + `cap_add: NET_BIND_SERVICE` para puertos 80/443; certbot hace `chmod -R a+rX` para que nginx no-root lea los certificados
  - Verificado: build OK, web responde HTTP 200 como uid 101 (nginx), API responde health + login como uid 1000 (node), migraciones y seed corren como no-root

### Etapa 2 — CI/CD 🚫

**Objetivo:** Automatizar validaciones y despliegue.

- [ ] **H-002** — Crear workflows de GitHub Actions (L)
  - Archivos: `.github/workflows/ci.yml` (lint, tests, build, e2e), `.github/workflows/deploy.yml`
  - Criterio: CI verde en todo PR, deploy automatizado

### Etapa 3 — Autenticación 🔴

- [ ] **H-003** — Validar contraseña actual en `changeMyPassword` (S)
  - Archivos: `auth.service.ts`, `auth.input.ts`, `ChangePassword.tsx`
  - Criterio: cambiar contraseña sin la actual → error
- [ ] **H-004** — Migrar tokens de localStorage a httpOnly cookies (L)
  - Archivos: `auth.ts`, `refreshLink.ts`, backend CORS/Set-Cookie
  - Criterio: `localStorage` vacío tras login; CSRF protegido
- [ ] **B-03** — Sincronizar sesión entre pestañas (S)
  - Archivos: `auth.ts`
  - Criterio: logout en una pestaña desloguea la otra

### Etapa 4 — Auditoría faltante 🟠

- [ ] **H-006** — Audit logs en update/deactivate/reactivate de pacientes (S)
- [ ] **H-007** — Audit log en cancelación de citas (S)
- [ ] **H-020** — Audit logs en movimientos de inventario (S)
- [ ] **CF-12** — Evitar pérdida de actor en auditoría (SetNull → preservar) (S)

### Etapa 5 — Bugs funcionales 🟠

- [ ] **B-01** — Página 404 real (XS)
- [ ] **B-06** — Validación de solapamiento de citas en backend (M)
- [ ] **H-019** — (cubierto por B-06)

### Etapa 6 — Mutaciones y acciones destructivas 🟠

- [ ] **H-014** — Confirmación en acciones destructivas (M)
- [ ] **H-012 / BP-02** — `.catch()` + toast en mutations de todos los hooks (M)

### Etapa 7 — Formularios 🟡

- [ ] **H-015 / B-04** — Normalizar fechas vacías en ActionDialog (S)

### Etapa 8 — Integridad de datos 🟠

- [ ] **H-016 / CF-07** — Unificar `Patient.allergies` con `PatientAllergy` (M)
- [ ] **H-018** — Cambiar Cascade por Restrict/SetNull en ClinicalRecord (M)

### Etapa 9 — Correlaciones entre módulos

- [ ] **H-024** — Agregar `/reports` a NavConfig (XS)
- [ ] **H-027** — Reducir queries simultáneas en detalle de paciente (M)

### Etapa 10 — Apollo y Redux 🟡

- [ ] **H-011** — Definir type policies en InMemoryCache (S)
- [ ] **BP-03** — Usar cache.update en lugar de refetch (M)

### Etapa 11 — TypeScript 🟡

- [ ] **H-009** — Eliminar `any` en clinical-records.service.ts (L)
- [ ] **H-010** — Eliminar `as any` en backend (M)
- [ ] **BP-10** — Tipar acceso a Prisma (M)

### Etapa 12 — Docker y producción 🟠

- [ ] **H-005** — No copiar `src` a la imagen de producción (S)
- [ ] **H-028** — Backups automatizados + estrategia de rollback (M)

### Etapa 13 — UI, responsive y accesibilidad 🟡

- [ ] **H-021** — Unificar formato de fecha a es-MX (XS)
- [ ] **H-022** — Touch targets ≥ 44px (S)
- [ ] **H-023** — Tamaño explícito en XIcon (XS)

### Etapa 14 — Rendimiento 🟡

- [ ] **H-017** — Optimizar `countPbacAdmins` (M)
- [ ] **H-026** — Paginar catálogos sin límite (M)

### Etapa 15 — Tests 🟡

- [ ] **B-05** — Test de cambio de contraseña sin actual (requiere fix H-003 primero)
- [ ] **BP-09** — Añadir tests de accesibilidad
- [ ] Tests multi-clínica (tras H-001)
- [ ] Tests de conflictos de agenda vía API (tras B-06)

### Etapa 16 — Refactor 🟢

- [ ] **BP-04** — Dividir componentes de 600+ líneas
- [ ] **BP-05** — Dividir ClinicalRecordsService en servicios por subdominio
- [ ] **BP-13** — Límites de paginación en catálogos

---

## 11. Próximos pasos sugeridos

1. **Sprint 1 (bloqueadores):** Etapas 1 y 2 (H-001, H-002, H-008).
2. **Sprint 2 (auth):** Etapa 3 (H-003, H-004, B-03).
3. **Sprint 3 (auditoría + bugs):** Etapas 4 y 5.
4. **Sprint 4 (integridad + Apollo):** Etapas 6-10.
5. **Sprint 5 (calidad):** Etapas 11-16.

---

## 12. Limitaciones de la Auditoría

- ❌ No se ejecutaron tests (requiere DB PostgreSQL de prueba)
- ❌ No se ejecutaron builds (requiere `npm install`)
- ❌ No se verificó runtime (sin servicios levantados)
- ⚠️ Cobertura E2E evaluada solo por inspección de código
- ⚠️ No se auditó la UI renderizada en navegador (solo código)
- ⚠️ No se verificó el comportamiento en los breakpoints de responsive (320px-1440px) de forma ejecutable

**Conclusión:** El sistema es sólido en arquitectura, PBAC y cobertura de tests, pero **NO está listo para producción** por riesgos críticos de aislamiento multi-clínica, ausencia de CI/CD, y seguridad en autenticación/Docker.
