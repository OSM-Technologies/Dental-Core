# Auditoría de UI/UX y Arquitectura Frontend — DentalCore

**Fecha:** 23 de julio de 2026  
**Rol:** Senior Product Designer & Frontend Architect  
**Proyecto:** DentalCore (Sistema Web de Gestión Clínica Dental)  
**Stack Frontend:** React 19, Vite, TypeScript, Apollo Client, GraphQL, Tailwind CSS v4, Base UI, Shadcn UI  

---

## 1. Resumen Ejecutivo

### Evaluación General
DentalCore cuenta con una base tecnológica sólida basada en **React 19, Vite, TypeScript y Apollo Client**. El layout principal (`AppShell`) y la navegación lateral (`Sidebar`) están correctamente estructurados con persistencia en `localStorage`. Sin embargo, la interfaz gráfica actual refleja el estado de un **prototipo técnico inicial** con patrones visuales heterogéneos, inconsistencias de diseño y severos cuellos de botella en la experiencia de usuario (UX) clínica.

### Nivel de Madurez Visual Actual
**Nivel 2 / 5 (Funcional temprano / Inconsistente)**  
El sistema cuenta con flujos completos de GraphQL y componentes de UI funcionales, pero carece de un sistema de diseño estricto y unificado. Existen inconsistencias en radios de borde, escala tipográfica, idioma de la interfaz y densidad de información.

### Fortalezas Principales
1. **Infraestructura Limpia:** Código TypeScript ordenado, tipado sólido en llamadas GraphQL mediante Apollo Client y estructura clara de páginas/hooks.
2. **Navegación Base Fluida:** `AppShell` responsivo con `Sidebar` colapsable, menú de usuario con avatar e integración de pestañas para rutas futuras.
3. **Manejo de Carga:** Uso constante de componentes `Skeleton` durante el fetch de datos en la mayoría de vistas.
4. **Cobertura de Pruebas:** Suite de pruebas con Vitest y Testing Library passing (65 tests ejecutados correctamente).

### Problemas Principales
1. **Cuello de Botella Operativo en Formularios (Uso de UUIDs Manuales):** Para agendar citas o agregar miembros del personal, el usuario debe escribir o pegar IDs de formato UUID en campos de texto plano. Esto destruye la usabilidad en un entorno clínico real.
2. **Falta de Alertas Clínicas Críticas y Detalle de Paciente:** No existe un panel o *Drawer* para visualizar el historial del paciente, y las alergias se tratan como un campo de texto secundario sin tratamiento visual prioritario (alertas/badges de alto contraste).
3. **Inconsistencia Visual y Borde de Radios en Conflicto:** Los inputs, botones y badges utilizan `rounded-4xl` (diseño altamente pildorado / cápsula), mientras que las tarjetas usan `rounded-2xl` y los modales `rounded-xl`.
4. **Inconsistencia Lingüística:** La interfaz combina labels en inglés (*"Total Patients"*, *"Dentist Occupancy"*, *"New Appointment"*) con mensajes de error o contexto en español (*"Credenciales inválidas"*), incumpliendo el requerimiento de un sistema operado en clínicas mexicanas con formato de moneda MXN.
5. **Ausencia de Sistema de Notificaciones Toast:** Ninguna acción de creación, actualización o desactivación entrega retroalimentación flotante (*toast feedback*); los modales se cierran en silencio tras la mutación.
6. **Inconsistencia en Contenedores de Página:** Cada vista define un contenedor propio (`max-w-3xl`, `max-w-4xl`, `max-w-5xl`, `max-w-6xl`), ignorando la clase global `.page-content` definida en `index.css`.

### Riesgo UX más Importante
**Fricción y Error Humano en la Operación Diaria:** Obligar a la recepcionista o al odontólogo a ingresar UUIDs manualmente para agendar citas o registrar pacientes imposibilita el uso del sistema en producción y genera riesgo de asignar citas a pacientes erróneos.

### Oportunidad Visual más Importante
Unificar DentalCore bajo un **Sistema de Diseño Clínico Moderno (Light-First)**, estandarizando componentes de tabla (`DataTable`), autocompletados de pacientes/personal (`SearchableSelect`), paneles laterales (`Drawer`) y tokens semánticos con contraste clínico adecuado (Menta/Teal + Slate + Amber/Rose).

---

## 2. Inventario de Pantallas y Componentes

| Módulo | Ruta Real | Pantalla | Estado | Componentes Principales | Calidad Visual (1-5) | Observaciones |
| :--- | :--- | :--- | :--- | :--- | :---: | :--- |
| **Auth** | `/login` | Iniciar Sesión | Completo | `Card`, `Input`, `Button`, `Alert` | 3.5 | Funcional y limpio. Falta identidad visual de clínica y mejor espaciado móvil. |
| **Core** | N/A | App Shell & Layout | Completo | `AppShell`, `Sidebar`, `MobileNavigation`, `UserMenu` | 4.0 | Bien estructurado. Colapsable funcional. Falta unificar header con acciones globales. |
| **Dashboard** | `/dashboard` | Panel Operativo | Completo | `Card`, `Tabs`, `Badge`, `Progress` | 3.0 | 7 tarjetas KPI con etiquetas en inglés. Tarjeta impar rompe cuadrícula en móvil. |
| **Pacientes** | `/patients` | Directorio de Pacientes | Parcial | `Card`, `Input`, `Tabs`, `Dialog` | 2.5 | Renderiza lista de tarjetas en lugar de tabla. No hay vista de detalle/expediente del paciente. |
| **Citas** | `/schedule` | Agenda de Citas | Completo | `Tabs`, `Card`, `Badge`, `Dialog` | 2.0 | Vista semanal en móvil rompe pantalla (`grid-cols-7`). Formulario requiere UUID manual. |
| **Personal** | `/staff` | Gestión de Equipo | Completo | `Card`, `Input`, `Tabs`, `Dialog` | 2.5 | Formulario requiere UUID del usuario autenticado. Botón "← Back" redundante. |
| **Tratamientos** | `/treatments` | Catálogo de Servicios | Completo | `Card`, `Input`, `Textarea`, `Tabs` | 3.0 | Precios sin formato de moneda MXN. Pestaña "Patient View" muestra estado borrador incompleto. |
| **Configuración** | `/settings` | Configuración de Clínica | Completo | `Card`, `Switch`, `Tabs`, `Dialog` | 2.5 | Cuadrícula de 3 columnas comprimida en laptops. Selector de tema Light/Dark no aplica estilos dark reales. |

---

## 3. Hallazgos Positivos

1. **Layout Arquitectónico Limpio (`AppShell.tsx`):**
   - Manejo responsivo adecuado para escritorio (`lg:flex`) y móvil mediante `Sheet` (`MobileNavigation.tsx`).
   - Estado de colapso de la barra lateral persistido en `localStorage` (`sidebar_collapsed`).
   - Identificación clara de módulos actuales y secciones con badge *"Próximamente"* (`FUTURE_NAV`).
2. **Consistencia de Carga (Skeletons):**
   - Todas las páginas implementan un estado `loading` con variantes del componente `Skeleton` imitando la forma de la vista final.
3. **Manejo Centralizado de Temas CSS (`index.css`):**
   - Configuración de Tailwind CSS v4 usando `@theme inline` que mapea variables CSS `--dc-*` hacia tokens de Shadcn/Base UI.
   - Definición de fuentes variables `@fontsource-variable/inter` y `@fontsource-variable/manrope`.
4. **Patrón de Modales de Confirmación Existentes:**
   - En cancelación de citas, desactivación de personal y desactivación de clínica se utilizan diálogos dedicados para prevenir acciones destructivas accidentales.
5. **Arquitectura de Custom Hooks Integrada con Apollo Client:**
   - La lógica de negocio y consultas GraphQL está aislada en hooks limpios (`usePatients`, `useAppointments`, `useDashboard`, `useStaff`, `useTreatments`, `useClinicSettings`).

---

## 4. Problemas Encontrados

| ID | Pantalla | Componente | Descripción | Evidencia Observada | Impacto | Severidad | Recomendación | Esfuerzo |
| :--- | :--- | :--- | :--- | :--- | :--- | :---: | :--- | :---: |
| **BUG-01** | Citas / Personal | `AppointmentForm`, `AddEditDialog` | Formulario exige ingresar UUIDs de texto plano para Paciente, Personal y Tratamiento. | `<Input value={form.patientId} placeholder="UUID" />` | Imposibilita la captura rápida por recepción. | **Crítica** | Reemplazar inputs de UUID por `SearchableSelect` / Autocompletado con búsqueda por nombre. | **L** |
| **BUG-02** | Pacientes | `PatientDirectoryPage`, `PatientCard` | Ausencia de vista detallada de paciente y visibilidad nula de alergias. | Al hacer clic en un paciente solo aparecen botones Edit/Deact; no hay modal/drawer de expediente. | Riesgo médico por no visualizar alergias antes de una cita. | **Crítica** | Crear `PatientDetailDrawer` que despliegue historial, alergias resaltadas en rojo y citas. | **L** |
| **BUG-03** | Citas | `AppointmentCalendarPage` | Cuadrícula semanal insostenible en pantallas móviles. | `className="grid grid-cols-7 gap-2"` fuerza 7 columnas de ~40px en teléfonos. | Vista semanal completamente ilegible e inutilizable en teléfonos. | **Crítica** | Convertir vista semanal en carrusel de días o lista colapsada en breakpoints menores a `md`. | **M** |
| **BUG-04** | Global | Sistema de UI | Inconsistencia de idioma (Inglés dominante en interfaz para negocio en MX). | Labels como *"Total Patients"*, *"Dentist Occupancy"*, *"Est. Revenue"*, *"New Patient"*. | Confusión en personal clínico hispanohablante. | **Alta** | Traducir 100% de la UI al español e internacionalizar strings. | **M** |
| **BUG-05** | Global | `button.tsx`, `input.tsx`, `badge.tsx` | Border-radius pildorado (`rounded-4xl`) en conflicto con tarjetas (`rounded-2xl`). | Botones e inputs lucen cápsulas redondas estilo chat móvil junto a tarjetas ortogonales. | Incoherencia en el lenguaje visual. | **Alta** | Estandarizar `--dc-radius: 0.5rem` (`8px`) para botones e inputs, y `12px` para tarjetas/modales. | **S** |
| **BUG-06** | Global | Todas las páginas | Ausencia de sistema de notificaciones Toast tras mutaciones GraphQL. | Al guardar paciente, cita o tratamiento, el diálogo se cierra sin mensaje de éxito o error. | Incertidumbre en el usuario sobre si la acción se ejecutó. | **Alta** | Integrar `Sonner` / `Toaster` y disparar toasts de éxito/error en todos los hooks. | **S** |
| **BUG-07** | Pacientes | `PatientDirectoryPage` | Acciones destructivas (desactivación de paciente) sin confirmación previa. | Al hacer clic en "Deact" en la tarjeta de paciente, la mutación se dispara inmediatamente. | Pérdida de estado activo por clics accidentales. | **Alta** | Envolver desactivación de paciente en `ConfirmDialog`. | **XS** |
| **BUG-08** | Global | Todas las páginas | Inconsistencia en contenedores de página y márgenes máximos. | `max-w-3xl`, `max-w-4xl`, `max-w-5xl` y `max-w-6xl` usados arbitrariamente por página. | Alineación visual rota al navegar entre pestañas. | **Media** | Utilizar un componente `PageHeader` y el contenedor unificado `max-w-7xl` (o `.page-content`). | **S** |
| **BUG-09** | Configuración | `AppPreferencesCard` | Cambio de tema claro/oscuro no aplica estilos globales en el DOM. | El switch cambia el estado en React pero no agrega la clase `.dark` a `document.documentElement`. | Función de tema oscuro inoperante. | **Media** | Conectar `AppPreferencesCard` con un proveedor de tema (`ThemeProvider`) activo. | **S** |
| **BUG-10** | Tratamientos | `TreatmentCard`, `TreatmentCatalogPage` | Precios en texto plano sin formato monetario MXN estandarizado. | Renderiza `${treatment.price}` (ej. `$1500`) en vez de `$1,500.00 MXN`. | Aspecto poco profesional en montos financieros. | **Media** | Crear helper `formatCurrencyMXN` y aplicarlo globalmente. | **XS** |
| **BUG-11** | App Shell | `AppShell.tsx`, `Sidebar.tsx` | Botón de navegación móvil solapado sobre el contenido en pantallas pequeñas. | `Button` con `fixed top-3 left-3 z-30` tapa títulos de páginas en móviles. | Títulos de página inaccesibles visualmente en móviles. | **Media** | Mover el botón móvil a una barra superior fija (`TopBar`) exclusiva para pantallas reducidas. | **S** |
| **BUG-12** | Personal / Tratamientos | `StaffManagementPage`, `TreatmentCatalogPage` | Botón "← Back" redundante en la parte superior de las páginas. | `<Button variant="link">← Back</Button>` presente cuando la navegación se hace desde el Sidebar. | Desperdicio de espacio vertical y navegación confusa. | **Baja** | Eliminar el botón "← Back" en vistas principales accesibles desde el menú lateral. | **XS** |
| **BUG-13** | Tratamientos | `TreatmentCatalogPage` | Pestaña "Patient View" muestra un estado "Próximamente" dentro del flujo activo. | La pestaña secundaria es un card gris con mensaje estático de funcionalidad futura. | Sensación de sistema incompleto. | **Baja** | Deshabilitar la pestaña o reemplazarla por un resumen de tratamientos aplicados recientemente. | **XS** |
| **BUG-14** | Dashboard | `DashboardPage` | 7 tarjetas de KPI generan cuadrícula impar con espacio desaprovechado. | En pantallas `md`, 7 elementos en `grid-cols-4` dejan un hueco vacío al final. | Asimetría visual en la pantalla principal. | **Baja** | Reorganizar KPIs en 4 métricas principales + 3 secundarias o ajustar cuadrícula a 4/3 columnas. | **S** |
| **BUG-15** | Global | Todas las páginas | Sin componentes unificados para estados vacíos (`EmptyState`) y errores (`ErrorState`). | Cada página implementa un `<Card><CardContent>No data...</CardContent></Card>` distinto. | Inconsistencia de diseño. | **Media** | Crear componentes reusables `<EmptyState />` y `<ErrorState />` con ilustraciones/iconos. | **S** |

---

## 5. Auditoría Pantalla por Pantalla

### 5.1. Login (`/login`)
- **Propósito:** Autenticación de personal médico y administrativo.
- **Estructura Actual:** Tarjeta centrada en pantalla con logo en círculo (`DC`), campos para correo y contraseña, toggle de visibilidad de contraseña y botón de ingreso.
- **Puntos Fuertes:** Limpio, enfocado y con manejo de error vía `Alert`.
- **Problemas:** El fondo blanco puro no genera contraste con la tarjeta. En móviles pega a los bordes laterales.
- **Cambios Propuestos:** Agregar un fondo sutil en tono mienta/gris (`#F4F7F6`), logotipo actualizado con isotipo de diente/clínica, e incorporar atajo para "Recordar correo".
- **Comportamiento Responsive:** `w-full max-w-md mx-4` garantizando padding táctil en pantallas pequeñas.
- **Estados Faltantes:** Estado deshabilitado en input durante la mutación, mensaje de recuperación de contraseña.

### 5.2. Dashboard (`/dashboard`)
- **Propósito:** Resumen operativo diario de la clínica dental.
- **Estructura Actual:** Header con acciones rápidas, selector de período (Tabs), 7 tarjetas de KPI, lista de próximas citas, ocupación por dentista (Progress bars) y tratamientos más utilizados.
- **Puntos Fuertes:** Gran densidad de información útil para el director médico.
- **Problemas:** Texto 100% en inglés. La tarjeta impar de KPIs genera asimetría. Barras de progreso de ocupación sin indicación visual clara de sobrecupo (>100%).
- **Cambios Propuestos:** Traducir al español (*"Pacientes Totales"*, *"Ingresos Estimados"*, *"Próximas Citas"*). Rediseñar KPIs a 4 tarjetas principales superiores y 3 métricas secundarias en barra horizontal.
- **Comportamiento Responsive:** En móviles, colapsar KPIs en un carrusel deslizable o cuadrícula 2x2.
- **Estados Faltantes:** Skeleton específico para gráficas de barras y estado vacío ilustrado para "Sin citas próximas".

### 5.3. Directorio de Pacientes (`/patients`)
- **Propósito:** Gestión y búsqueda del catálogo de pacientes.
- **Estructura Actual:** Barra de búsqueda, pestañas de filtro (Todos, Activos, Inactivos), lista vertical de tarjetas de paciente y modal de alta/edición.
- **Puntos Fuertes:** Búsqueda rápida y avatares con colores dinámicos basados en nombre.
- **Problemas:**
  - Se muestra como una lista de tarjetas estiradas horizontalmente en pantallas anchas en lugar de una tabla de datos organizada.
  - No hay vista de detalle/expediente del paciente (al hacer clic solo permite editar).
  - Desactivación directa sin confirmación.
- **Cambios Propuestos:**
  - Sustituir las tarjetas por una tabla de datos (`DataTable`) con columnas: Paciente, ID, Teléfono, Alergias (Badge rojo), Estado y Acciones.
  - Crear un `PatientDetailDrawer` que se abra al hacer clic en cualquier fila para consultar el historial clínico, alergias y contactos de emergencia.
  - Agregar diálogo de confirmación para desactivación.
- **Comportamiento Responsive:** En móvil, transformar filas de la tabla en tarjetas compactas enfocadas en Nombre, Teléfono y Alergias.

### 5.4. Agenda de Citas (`/schedule`)
- **Propósito:** Programación y seguimiento de la agenda diaria/semanal.
- **Estructura Actual:** Selector Día/Semana, picker de fecha, input de filtro por odontólogo, cuadrícula de calendario y modal de creación de cita.
- **Puntos Fuertes:** Múltiples acciones por cita (Confirmar, Completar, Cancelar, No asistió) con insignias de color.
- **Problemas:**
  - El formulario de cita requiere ingresar el UUID del paciente y del odontólogo a mano.
  - La vista semanal usa `grid-cols-7` fijo, colapsando en teléfonos a columnas de 40px ilegibles.
- **Cambios Propuestos:**
  - Integrar un selector con autocompletado (`SearchableSelect`) para Pacientes y Odontólogos.
  - Rediseñar la vista semanal en móviles a una vista de días navegables con pestañas o carrusel.
- **Comportamiento Responsive:** Móvil = Lista diaria densa con bloques horarios (08:00 - 20:00). Escritorio = Cuadrícula semanal completa.

### 5.5. Gestión de Personal (`/staff`)
- **Propósito:** Directorio y administración del equipo clínico.
- **Estructura Actual:** Búsqueda, pestañas de filtro por estado, lista de tarjetas de personal y modales de alta/edición y desactivación.
- **Puntos Fuertes:** Diálogo de desactivación con advertencia explícita ya implementado.
- **Problemas:** Botón "← Back" redundante. Formulario de alta exige un `userId` UUID existente.
- **Cambios Propuestos:** Convertir a `DataTable`. Permitir seleccionar usuario existente mediante desplegable o invitar por correo electrónico.

### 5.6. Catálogo de Tratamientos (`/treatments`)
- **Propósito:** Administración de tratamientos, precios y duraciones estimadas.
- **Estructura Actual:** Búsqueda, lista de tarjetas de tratamiento, modal de creación/edición y pestaña borrador "Patient View".
- **Puntos Fuertes:** Formulario simple con validación numérica para precio y duración.
- **Problemas:** Formato de precio sin moneda local (ej. `$1500` en lugar de `$1,500.00 MXN`). Pestaña "Patient View" innecesaria en esta fase.
- **Cambios Propuestos:** Ocultar pestaña "Patient View" hasta su desarrollo. Formatear precios con estándar MXN. Organizar tratamientos por categorías (ej. Odontopediatría, Ortodoncia, Endodoncia).

### 5.7. Configuración de Clínica (`/settings`)
- **Propósito:** Ajustes del perfil de la clínica, horarios de atención y preferencias del sistema.
- **Estructura Actual:** Layout en cuadrícula de 3 columnas con tarjetas para Perfil, Horarios, Personal, Preferencias y Desactivación.
- **Puntos Fuertes:** Configuración completa de horarios por día de la semana.
- **Problemas:** Las 3 columnas se amontonan en pantallas de laptop (1280px). El selector de tema no activa la clase oscura en el DOM.
- **Cambios Propuestos:** Reestructurar a layout de 2 columnas o pestañas verticales (General, Horarios, Notificaciones, Seguridad). Arreglar el `ThemeProvider` global.

### 5.8. App Shell y Navegación (`AppShell.tsx`, `Sidebar.tsx`)
- **Propósito:** Marco global de la aplicación SSS.
- **Estructura Actual:** Sidebar fijo/colapsable a la izquierda, contenido principal a la derecha y menú de usuario desplegable al pie del sidebar.
- **Puntos Fuertes:** Animaciones suaves de colapso y Tooltips cuando está colapsado.
- **Problemas:** El botón flotante de menú móvil interfiere con los títulos de las páginas.
- **Cambios Propuestos:** Integrar un `TopHeader` fijo que contenga el botón hamburguesa móvil, título del módulo activo, indicador de clínica activa y `UserMenu`.

---

## 6. Sistema de Diseño Propuesto

### Dirección Visual
Evolución a una interfaz **Clínica, Profesional, Pulida y Light-First**, inspirada en los estándares de SaaS médicos modernos (como Veeva, Healthie o AthenaHealth). Se elimina la apariencia "pildorada" informal para adoptar radios ortogonales suaves (`8px` en controles, `12px` en contenedores) y una paleta sobria con alto contraste de legibilidad.

### Paleta de Colores Semánticos

```css
/* DentalCore Clinical Palette Tokens */
:root {
  /* Marca y Acción Principal (Menta / Teal Clínico) */
  --dc-primary: #00897B;                /* Teal médico primario */
  --dc-primary-hover: #00796B;          /* Hover oscuro */
  --dc-primary-foreground: #FFFFFF;     /* Texto sobre primario */
  --dc-surface-primary: #E0F2F1;        /* Fondo claro de realce */

  /* Colores Neutros y Superficies */
  --dc-base: #FFFFFF;                   /* Tarjetas y modales */
  --dc-background: #F4F7F6;             /* Canvas general de la app */
  --dc-ink: #111827;                    /* Texto principal (Dark Charcoal) */
  --dc-ink-muted: #6B7280;              /* Texto secundario */
  --dc-border: #E5E7EB;                 /* Bordes de división */
  --dc-focus-ring: rgba(0, 137, 123, 0.35);

  /* Radios de Borde Estandarizados */
  --dc-radius-control: 0.5rem;          /* 8px para Buttons, Inputs, Selects */
  --dc-radius-card: 0.75rem;            /* 12px para Cards, Modales, Drawers */
  --dc-radius-badge: 9999px;            /* Full pill exclusivo para Badges */

  /* Estados Semánticos Clínicos */
  --dc-success: #10B981;                /* Confirmado / Completado */
  --dc-success-surface: #ECFDF5;
  --dc-warning: #F59E0B;                /* Programado / Pendiente */
  --dc-warning-surface: #FFFBEB;
  --dc-danger: #EF4444;                 /* Cancelado / No asistió / Alergia */
  --dc-danger-surface: #FEF2F2;
  --dc-info: #3B82F6;                   /* Activo / En proceso */
  --dc-info-surface: #EFF6FF;
}
```

### Tipografía y Escala
- **Fuente Principal (Cuerpo y Controles):** `Inter Variable`, `system-ui`, `sans-serif`
- **Fuente de Encabezados:** `Manrope Variable`, `system-ui`, `sans-serif`

| Token | Tamaño (px / rem) | Peso | Altura de Línea | Uso Principal |
| :--- | :--- | :--- | :--- | :--- |
| `text-display` | 28px / 1.75rem | Bold (700) | 1.2 | Titulares principales de dashboard |
| `text-h1` | 22px / 1.375rem | Bold (700) | 1.25 | Títulos de página (`PageHeader`) |
| `text-h2` | 18px / 1.125rem | SemiBold (600) | 1.3 | Títulos de sección y tarjetas |
| `text-body` | 14px / 0.875rem | Regular (400) | 1.5 | Texto general, celdas de tabla |
| `text-small` | 12px / 0.75rem | Medium (500) | 1.4 | Etiquetas de campo, textos secundarios |
| `text-micro` | 11px / 0.6875rem | SemiBold (600) | 1.2 | Texto dentro de badges e insignias |

### Dimensiones Estándar de Controles

```
+-----------------------------------------------------------------------+
|  Input / Select / Button Primario                                     |
|  Height: 40px (h-10) | Padding: px-3.5 | Radius: 8px (rounded-lg)  |
+-----------------------------------------------------------------------+

+-----------------------------------------------------------------------+
|  Button Secundario / Acción de Tabla                                  |
|  Height: 32px (h-8)  | Padding: px-3   | Radius: 8px (rounded-lg)  |
+-----------------------------------------------------------------------+

+--------------------------------------------------+
|  Badge Semántico / Tag                           |
|  Height: 22px (h-5.5)| Padding: px-2.5 | Pill    |
+--------------------------------------------------+
```

- **Ancho Máximo Estándar del Contenido:** `1280px` (`max-w-7xl px-4 sm:px-6 lg:px-8`).

---

## 7. Arquitectura de Componentes UI

Para eliminar la duplicación de código y garantizar consistencia, se propone crear o estandarizar los siguientes componentes compartidos en `web/src/components/common/` y `web/src/components/ui/`:

### 1. `PageHeader`
- **Responsabilidad:** Encabezado unificado de página con título, subtítulo y ranuras para acciones secundarias y primarias.
- **Props:** `title: string`, `description?: string`, `actions?: React.ReactNode`, `breadcrumbs?: BreadcrumbItem[]`.
- **Módulos:** Reutilizado en todos los módulos (`/dashboard`, `/patients`, `/schedule`, `/staff`, `/treatments`, `/settings`).

### 2. `DataTable`
- **Responsabilidad:** Renderizado estandarizado de tablas con soporte para ordenamiento, paginación, selección de filas y estados de carga/vacío.
- **Props:** `data: T[]`, `columns: ColumnDef<T>[]`, `loading?: boolean`, `pagination?: PaginationProps`.
- **Módulos:** Reutilizado en Pacientes, Personal y Tratamientos.

### 3. `SearchableSelect`
- **Responsabilidad:** Desplegable de selección con barra de búsqueda integrada para objetos complejos (Pacientes, Personal, Tratamientos).
- **Props:** `options: { label: string; value: string; sublabel?: string }[]`, `value: string`, `onChange: (val: string) => void`, `placeholder: string`, `loading?: boolean`.
- **Módulos:** Reutilizado en el formulario de Citas y asignación de Personal.

### 4. `PatientDetailDrawer`
- **Responsabilidad:** Panel lateral deslizante para inspeccionar el expediente rápido de un paciente (Alergias en Banner Rojo, Teléfono, Email, Contacto de Emergencia, Citas recientes).
- **Props:** `patientId: string | null`, `open: boolean`, `onClose: () => void`.
- **Módulos:** Módulo de Pacientes y Agenda de Citas.

### 5. `ConfirmDialog`
- **Responsabilidad:** Modal genérico de confirmación para acciones destructivas o críticas.
- **Props:** `open: boolean`, `title: string`, `description: string`, `confirmText?: string`, `variant?: 'destructive' | 'default'`, `onConfirm: () => void`, `onClose: () => void`.
- **Módulos:** Desactivación de Pacientes, Personal, Tratamientos y Cancelación de Citas.

### 6. `EmptyState` & `ErrorState`
- **Responsabilidad:** Presentación visual uniforme cuando no existen registros o la consulta falla.
- **Props:** `icon: LucideIcon`, `title: string`, `description: string`, `action?: { label: string; onClick: () => void }`.
- **Módulos:** Reutilizado en todas las páginas y tablas.

---

## 8. Reglas Responsive

| Componente / Elemento | Móvil (360px – 430px) | Tablet (768px) | Escritorio (1280px – 1440px+) |
| :--- | :--- | :--- | :--- |
| **Sidebar & Layout** | Oculto. Botón hamburguesa en barra superior fija abridores de `Sheet` lateral. | Oculto o colapsado a versión iconos (64px). | Visible fijo (`w-56` expandido / `w-16` colapsado). |
| **PageHeader** | Título en una línea, acciones primarias apiladas verticalmente abajo (`flex-col`). | Título e información a la izquierda, acciones a la derecha (`flex-row`). | Disposición horizontal completa con margen máximo de `1280px`. |
| **Tablas de Datos (`DataTable`)** | Se convierte en lista de tarjetas compactas mostrando 3 campos clave. | Tabla completa con scroll horizontal sutil si supera el ancho. | Tabla completa con todas las columnas visibles y acciones alineadas a la derecha. |
| **Calendario de Citas** | Solo vista **Día** disponible con selector rápido de fechas en tira horizontal. | Vistas Día y 3 Días disponibles. | Vistas **Día** y **Semana** (cuadrícula completa de 7 días). |
| **Tarjetas KPI (Dashboard)** | 2 columnas en cuadrícula. La 7ma tarjeta ocupa ancho completo (col-span-2). | 4 columnas en cuadrícula. | 4 columnas fijas en primera fila, 3 en segunda. |
| **Formularios en Diálogo** | Ancho 100% de pantalla con padding de 16px. Botones apilados verticalmente. | Ancho máximo `512px` (`max-w-lg`). Campos en 2 columnas cuando corresponda. | Ancho máximo `512px` o `640px`. Botones a la derecha. |
| **Panel de Configuración** | 1 columna vertical. | 2 columnas. | 3 columnas estructuradas o diseño de pestañas verticales. |

---

## 9. Matriz de Estados

| Componente / Pantalla | Loading | Empty | Error | Success | Disabled | Action Destructiva |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **Login** | Spinner dentro del botón. Inputs deshabilitados. | Formulario limpio con placeholders. | `Alert` rojo con icono de advertencia arriba. | Redirección a `/dashboard`. | Botón deshabilitado si faltan campos. | N/A |
| **Directorio Pacientes** | Skeleton de filas de tabla. | `<EmptyState>` con botón "+ Agregar Paciente". | `<ErrorState>` con botón "Reintentar". | Toast "Paciente guardado con éxito". | Botones de edición inactivos si sin permiso. | Modal de confirmación para desactivación. |
| **Agenda de Citas** | Skeleton de bloques de calendario. | Texto "Sin citas programadas para este día". | Banner de error en cabecera de la agenda. | Toast "Cita agendada correctamente". | Días pasados en gris claro. | Modal de motivo al cancelar cita. |
| **Formularios (Dialog)** | Botón con `Loader2` girando. Texto "Guardando...". | Campos vacíos o valores por defecto. | Texto rojo `--dc-danger` bajo el input correspondiente. | Cierre de modal + Toast de éxito. | Inputs no editables en modo lectura. | Botón con variante `destructive`. |

---

## 10. Prioridades de Implementación

### P0 — Bloqueantes (Funcionalidad y Operación Crítica)
1. **Búsqueda y Selección en Citas:** Reemplazar inputs de UUID manuales por `SearchableSelect` de Pacientes y Odontólogos.
2. **Alertas de Alergias y Detalle de Paciente:** Implementar `PatientDetailDrawer` y resaltar alergias con distintivo rojo de alto riesgo.
3. **Móvil en Calendario:** Corregir colapso visual de la vista semanal en móviles.

### P1 — Alta Prioridad (Consistencia Visual y UX Global)
4. **Traducción e Idioma:** Convertir 100% de los textos e interfaces al español.
5. **Estandarización de Tokens y Radios:** Ajustar `--dc-radius` a `8px` en botones e inputs (eliminar `rounded-4xl`) y `12px` en tarjetas.
6. **Sistema de Notificaciones Toast:** Integrar `Sonner` para retroalimentación en todas las mutaciones.
7. **Diálogos de Confirmación:** Proteger desactivación de pacientes con modal de advertencia.

### P2 — Mejora Importante (Estructura y Componentes)
8. **DataTables:** Reemplazar listas de tarjetas estiradas en Pacientes y Personal por componentes `DataTable`.
9. **Contenedor Único y PageHeader:** Estandarizar la anchura de las páginas a `max-w-7xl` mediante un `PageHeader` común.
10. **Arreglo del Tema Oscuro:** Corregir la integración del `ThemeProvider` en Configuración.

### P3 — Refinamiento Visual
11. **Formato Monetario MXN:** Formatear precios de tratamientos y métricas de ingresos con estándar `$1,500.00 MXN`.
12. **TopBar Móvil:** Limpiar el botón flotante de menú en móviles.
13. **Componentes EmptyState & ErrorState:** Reemplazar textos planos vacíos por componentes con iconos semánticos.

---

## 11. Plan de Implementación para Gemini

Este plan está dividido en tareas atómicas y secuenciales para su ejecución por un modelo de código.

### Tarea 1: Estandarización de Design Tokens, Paleta Semántica y Toast
- **Objetivo:** Actualizar `index.css` y los componentes base UI (`button.tsx`, `input.tsx`, `badge.tsx`) con los radios estandarizados (`8px`), colores clínicos semánticos e instalar/configurar el sistema de toasts (`Sonner`).
- **Archivos Probables:**
  - `web/src/index.css`
  - `web/src/components/ui/button.tsx`
  - `web/src/components/ui/input.tsx`
  - `web/src/components/ui/badge.tsx`
  - `web/src/App.tsx`
- **Criterios de Aceptación:**
  - Eliminación de clases `rounded-4xl` en botones e inputs.
  - Formulario de Login e Inputs adaptados a altura de 40px (`h-10`) y radio de 8px (`rounded-lg`).
  - Toast contenedor montado en `App.tsx` y funcional.
- **Riesgo:** Bajo.
- **Esfuerzo Estimado:** **S**

### Tarea 2: Componentes Base Compartidos (`PageHeader`, `EmptyState`, `ConfirmDialog`)
- **Objetivo:** Crear los componentes comunes reutilizables en `web/src/components/common/`.
- **Archivos Probables:**
  - `web/src/components/common/PageHeader.tsx`
  - `web/src/components/common/EmptyState.tsx`
  - `web/src/components/common/ConfirmDialog.tsx`
- **Criterios de Aceptación:**
  - Componente `PageHeader` renderiza título, descripción y botones de acción.
  - `ConfirmDialog` sustituye modales ad-hoc de desactivación.
- **Riesgo:** Bajo.
- **Esfuerzo Estimado:** **S**

### Tarea 3: Componente `SearchableSelect` y Corrección del Formulario de Citas
- **Objetivo:** Eliminar la entrada de UUIDs manuales en el modal de agendamiento de citas integrando búsqueda por nombre.
- **Archivos Probables:**
  - `web/src/components/common/SearchableSelect.tsx`
  - `web/src/pages/AppointmentCalendarPage.tsx`
  - `web/src/hooks/useAppointments.ts`
- **Criterios de Aceptación:**
  - Al agendar cita, el usuario busca al paciente por nombre/teléfono en un desplegable.
  - Selección de odontólogo mediante lista desplegable de personal activo.
- **Riesgo:** Medio.
- **Esfuerzo Estimado:** **L**

### Tarea 4: Expediente Rápido (`PatientDetailDrawer`) y Alertas de Alergias
- **Objetivo:** Permitir inspeccionar el expediente del paciente desde el directorio y la agenda de citas, resaltando alergias clínicamente peligrosas.
- **Archivos Probables:**
  - `web/src/components/patients/PatientDetailDrawer.tsx`
  - `web/src/pages/PatientDirectoryPage.tsx`
- **Criterios de Aceptación:**
  - Hacer clic en una fila de paciente abre un panel lateral con información completa.
  - Las alergias se muestran en un Banner/Badge destacado de color rojo (`bg-destructive/10 text-destructive`).
- **Riesgo:** Medio.
- **Esfuerzo Estimado:** **M**

### Tarea 5: Reestructuración de Tablas (`DataTable`) y Traducción de Pacientes / Personal
- **Objetivo:** Convertir listas de tarjetas en tablas ordenables y traducir toda la interfaz de Pacientes y Personal al español.
- **Archivos Probables:**
  - `web/src/components/common/DataTable.tsx`
  - `web/src/pages/PatientDirectoryPage.tsx`
  - `web/src/pages/StaffManagementPage.tsx`
- **Criterios de Aceptación:**
  - Pacientes y Personal se muestran en tablas fluidas en escritorio y tarjetas en móvil.
  - Idioma 100% en español (*"Directorio de Pacientes"*, *"Nuevo Paciente"*, *"Teléfono"*, *"Estado"*).
- **Riesgo:** Medio.
- **Esfuerzo Estimado:** **L**

### Tarea 6: Corrección Responsive del Calendario de Citas y TopBar Móvil
- **Objetivo:** Solucionar la vista semanal rota en móviles y el solapamiento del botón de menú móvil.
- **Archivos Probables:**
  - `web/src/pages/AppointmentCalendarPage.tsx`
  - `web/src/components/navigation/AppShell.tsx`
- **Criterios de Aceptación:**
  - En pantallas < 768px, la vista semanal se ajusta a navegación diaria por pestañas.
  - El botón móvil reside en una barra superior limpia (`TopBar`).
- **Riesgo:** Medio.
- **Esfuerzo Estimado:** **M**

### Tarea 7: Traducción y Formato Monetario MXN en Dashboard, Tratamientos y Configuración
- **Objetivo:** Unificar la moneda local (`$1,500.00 MXN`) y traducir Dashboard, Tratamientos y Configuración.
- **Archivos Probables:**
  - `web/src/lib/utils.ts`
  - `web/src/pages/Dashboard.tsx`
  - `web/src/pages/TreatmentCatalogPage.tsx`
  - `web/src/pages/ClinicSettingsPage.tsx`
- **Criterios de Aceptación:**
  - Todos los montos se formatean con helper `formatCurrencyMXN`.
  - Pestañas, métricas y botones traducidos al español.
- **Riesgo:** Bajo.
- **Esfuerzo Estimado:** **S**

---

## 12. Handoff Final

### PROMPT PARA GEMINI

```text
Actúa como un Desarrollador Frontend Senior experto en React 19, TypeScript, Tailwind CSS v4 y Shadcn UI.

Necesito que ejecutes la Tarea 1 del plan de auditoría de DentalCore: "Estandarización de Design Tokens, Paleta Semántica y Sistema de Toasts".

Instrucciones exactas:

1. Modifica `web/src/index.css`:
   - Define los tokens CSS de la paleta clínica semántica:
     --dc-primary: #00897B;
     --dc-primary-hover: #00796B;
     --dc-primary-foreground: #FFFFFF;
     --dc-surface-primary: #E0F2F1;
     --dc-background: #F4F7F6;
     --dc-ink: #111827;
     --dc-ink-muted: #6B7280;
     --dc-border: #E5E7EB;
     --dc-radius-control: 0.5rem; (8px)
     --dc-radius-card: 0.75rem; (12px)
   - Asegúrate de que el fondo del body sea var(--dc-background).

2. Modifica `web/src/components/ui/button.tsx`, `web/src/components/ui/input.tsx` y `web/src/components/ui/badge.tsx`:
   - Sustituye la clase `rounded-4xl` por `rounded-lg` (o use var(--radius-md)) en botones e inputs para eliminar la apariencia "pildorada" excesiva.
   - Ajusta la altura predeterminada de Input a `h-10` (40px) y padding `px-3.5`.
   - Conserva `rounded-full` exclusivamente en Badges y Avatares.

3. Configura el sistema de retroalimentación Toast:
   - Revisa si `sonner` o la solución de toast preferida existe o instala/configura un componente simple de Toast compatible con React 19 en `web/src/App.tsx`.

4. Traduce la pantalla de Login (`web/src/pages/Login.tsx`):
   - Asegúrate de que todos los textos estén en español correcto ("Correo electrónico", "Contraseña", "Iniciar sesión", "Ingresando...").
   - Ajusta la tarjeta para que use el nuevo fondo y los botones/inputs estandarizados.

Restricciones estStrictas:
- No modifiques archivos fuera del paquete `web`.
- Asegúrate de que la aplicación compile sin errores ejecutando `npm run build` en el directorio `web`.
- Asegúrate de que los tests pasen ejecutando `npm test` en el directorio `web`.
- No cambies los contratos GraphQL ni las llamadas en los hooks.
```
