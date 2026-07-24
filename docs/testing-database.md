# DentalCore - Base de datos de testing

## Requisitos

- Node.js 20+
- npm
- Docker (para PostgreSQL de testing)
- Puerto 5433 disponible

## Variables de entorno

Archivo de configuracion: `api/.env.test`

```env
POSTGRES_HOST=localhost
POSTGRES_PORT=5433
POSTGRES_USERNAME=postgres
POSTGRES_PASSWORD=postgres
POSTGRES_DATABASE=dental-core-test

JWT_ACCESS_SECRET=test-access-secret-integration
JWT_REFRESH_SECRET=test-refresh-secret-integration
JWT_ACCESS_EXPIRES=15m
JWT_REFRESH_EXPIRES=7d

ALLOW_TEST_DB_RESET=true
```

**IMPORTANTE**: `ALLOW_TEST_DB_RESET=true` es obligatorio para ejecutar el reset de la base de datos. Sin esta variable, el script de reset se rehusa a ejecutarse.

Estructura de archivos:
- `api/.env.test` - configuracion activa (NO versionar si contiene secrets reales)
- `api/.env.test.example` - plantilla de ejemplo (versionado)
- `api/.env.example` - desarrollo (versionado)
- `api/.env` - desarrollo activo (NO versionar)

## Iniciar PostgreSQL de testing

```bash
docker compose -f docker-compose.test.yml up -d
```

Esto crea un contenedor PostgreSQL 16 en el puerto 5433 con base de datos `dental-core-test`.

Para detener:
```bash
docker compose -f docker-compose.test.yml down
```

Para reiniciar completamente (datos temporales, se pierden al detener):
```bash
docker compose -f docker-compose.test.yml down && docker compose -f docker-compose.test.yml up -d
```

## Migraciones

Aplicar migraciones a la base de testing:

```bash
cd api
npm run db:test:migrate
```

## Reset de base de datos

Limpiar toda la informacion de la base de testing:

```bash
cd api
npm run db:test:reset
```

**Proteccion**: el reset verifica que:
1. `ALLOW_TEST_DB_RESET=true` este configurado
2. El nombre de la base de datos contenga "test"

Si cualquiera de estas condiciones no se cumple, el script aborta con un error.

## Seed

Insertar datos de prueba:

```bash
cd api
npm run db:test:seed
```

## Setup completo

Migraciones + reset + seed en un solo comando:

```bash
cd api
npm run db:test:setup
```

## Prisma Studio

Abrir Prisma Studio conectado a la base de testing:

```bash
cd api
npm run db:test:studio
```

## Verificacion del seed

Validar que los datos se insertaron correctamente:

```bash
cd api
npm run db:test:verify
```

## Iniciar la aplicacion con base de testing

Backend conectado a la BD de testing:

```bash
cd api
npm run start:dev:test
```

Esto carga `.env.test` automaticamente gracias a `DOTENV_CONFIG_PATH`.

Para desarrollo normal (BD dental-core en puerto 5432):

```bash
cd api
npm run start:dev
```

Para el frontend (igual en ambos casos):
```bash
cd web
npm run dev
```

## Alternar entre bases de datos

Resumen de comandos segun la BD que quieras usar:

| Entorno | Comando API | BD | Puerto |
|---------|------------|-----|--------|
| Desarrollo | `npm run start:dev` | dental-core | 5432 |
| Testing | `npm run start:dev:test` | dental-core-test | 5433 |

El `ConfigModule` de NestJS respeta `DOTENV_CONFIG_PATH` para elegir el archivo `.env` a cargar.

## Usuarios de prueba

| Email | Password | Rol PBAC | Staff Role |
|-------|----------|----------|-------------|
| admin@dentalcore.test | Admin123! | ADMIN | CHIEF ADMINISTRATOR |
| dentist@dentalcore.test | Dentist123! | DENTIST | DENTIST |
| dentist2@dentalcore.test | Dentist123! | DENTIST | DENTIST |
| dentist3@dentalcore.test | Dentist123! | DENTIST | DENTIST |
| dentist4@dentalcore.test | Dentist123! | DENTIST | DENTIST (INACTIVO) |
| reception@dentalcore.test | Reception123! | RECEPTIONIST | RECEPTIONIST |
| assistant@dentalcore.test | Assistant123! | ASSISTANT | ASSISTANT |

**Nota**: Las contrasenas solo funcionan en el entorno local de testing. No uses estas credenciales en produccion.

## Roles PBAC y permisos

### ADMIN
Permiso `*` (wildcard) - acceso total al sistema.

### DENTIST
- dashboard.read
- patient.read, patient.create, patient.update, patient.deactivate
- appointment.read, appointment.create, appointment.update, appointment.cancel
- treatment.read
- clinical_record.read, clinical_record.write, clinical_record.create
- clinical_note.create
- treatment_plan.read, treatment_plan.write, treatment_plan.approve

### RECEPTIONIST
- dashboard.read
- patient.read, patient.create, patient.update
- appointment.read, appointment.create, appointment.update, appointment.cancel
- treatment.read
- clinic.read
- staff.read

### ASSISTANT
- patient.read
- appointment.read
- treatment.read
- clinical_record.read
- staff.read
- dashboard.read

## Datos disponibles

### Resumen de registros

| Modelo | Cantidad |
|--------|----------|
| Clinic | 1 |
| Business Hours | 7 |
| Permissions | 26 |
| Roles | 4 |
| Users | 7 |
| Staff Members | 7 (3 odontologos activos, 1 inactivo, 1 administrador, 1 recepcionista, 1 asistente) |
| Treatments | 15 (14 activos, 1 inactivo) |
| Patients | 20 (18 activos, 2 inactivos) |
| Appointments | ~40 |
| Clinical Records | 5 |
| Clinical Notes | 3 |
| Patient Allergies | 3 |
| Patient Medications | 2 |
| Odontograms | 2 |
| Tooth Records | 7 |
| Diagnoses | 1 |
| Treatment Plans | 1 |

### Personal

| Nombre | Especialidad | Estado |
|--------|-------------|--------|
| Dra. Ana Martinez | Odontologia General | ACTIVO |
| Dr. Carlos Herrera | Endodoncia | ACTIVO |
| Dra. Fernanda Lopez | Ortodoncia | ACTIVO |
| Dr. Roberto Diaz | Odontopediatria | INACTIVO |
| Laura Gomez | N/A | ACTIVO |
| Miguel Torres | N/A | ACTIVO |

### Tratamientos

| Nombre | Precio | Duracion | Activo |
|--------|--------|----------|--------|
| Consulta general | $500.00 | 30 min | Si |
| Limpieza dental | $800.00 | 45 min | Si |
| Aplicacion de fluor | $350.00 | 15 min | Si |
| Resina dental | $1,200.00 | 45 min | Si |
| Extraccion simple | $900.00 | 30 min | Si |
| Endodoncia | $3,500.00 | 90 min | Si |
| Blanqueamiento dental | $2,500.00 | 60 min | Si |
| Corona dental | $4,500.00 | 90 min | Si |
| Ortodoncia - valoracion | $800.00 | 45 min | Si |
| Radiografia panoramica | $400.00 | 10 min | Si |
| Radiografia periapical | $150.00 | 5 min | Si |
| Sellador de fosetas y fisuras | $600.00 | 20 min | Si |
| Pulpotomia | $1,500.00 | 45 min | No |
| Curacion con ionomero | $700.00 | 30 min | Si |
| Protector bucal | $1,800.00 | 30 min | Si |

### Pacientes

20 pacientes con variedad de:
- Edades (desde 1958 hasta 2015)
- Activos (18) e inactivos (2)
- Con y sin correo electronico
- Con y sin alergias
- Con diferentes contactos de emergencia
- Pacientes nuevos en los ultimos 7 dias (~5)

### Citas

- Citas de hoy (~14)
- Citas de ayer (~6)
- Citas de manana (~3)
- Citas pasadas (~18)
- Citas futuras (~15)

Estados:
- SCHEDULED: ~25
- CONFIRMED: ~3
- COMPLETED: ~15
- CANCELLED: ~3
- NO_SHOW: ~2

Distribuidas entre 3 odontologos activos, sin conflictos de horario.

### Expedientes clinicos

- Juan Perez: expediente completo con alergia severa (penicilina), hipertension, medicacion (losartan), odontograma con 6 piezas, diagnostico, nota clinica y plan de tratamiento
- Luis Mendoza: multiples alergias medicamentosas (aspirina e ibuprofeno) y medicacion (enalapril)
- Valeria Sanchez: expediente simple con nota de rutina
- Maria Gonzalez: expediente vacio
- Mateo Aguilar: paciente pediatrico con odontograma

## Metricas esperadas del dashboard

Basado en los datos del seed:

- **Pacientes totales**: 20
- **Pacientes activos**: 18
- **Pacientes inactivos**: 2
- **Pacientes nuevos (ultimos 7 dias)**: ~5
- **Citas de hoy**: ~14
- **Citas completadas**: ~15
- **Citas canceladas**: ~3
- **Citas no asistidas**: ~2
- **Proximas citas**: ~15

Los ingresos se calculan a partir de las citas completadas con tratamiento asignado.

## Notas importantes

1. Esta base de datos es exclusivamente para testing y desarrollo local.
2. NUNCA ejecutes el reset o seed contra una base de datos de produccion.
3. La proteccion de reset verifica que el nombre de la BD contenga "test" y que ALLOW_TEST_DB_RESET=true.
4. Las contrasenas son locales y no deben usarse en ningun entorno productivo.
5. Los datos de pacientes son ficticios. Cualquier similitud con personas reales es coincidencia.
6. El contenedor de testing usa `tmpfs`, los datos se pierden al detener el contenedor.

## Solucion de errores comunes

### Error: "Refusing to reset database"
Configura `ALLOW_TEST_DB_RESET=true` en `.env.test` y verifica que `POSTGRES_DATABASE` contenga "test".

### Error: "prisma migrate deploy" no encuentra .env.test
El comando usa `DOTENV_CONFIG_PATH=.env.test`. Asegurate de ejecutar desde el directorio `api/`.

### Error: puerto 5433 ocupado
Deten el contenedor existente: `docker compose -f docker-compose.test.yml down`
O cambia el puerto en `docker-compose.test.yml` y `api/.env.test`.

### Error: no se puede conectar a PostgreSQL
Verifica que el contenedor este corriendo: `docker compose -f docker-compose.test.yml ps`
Verifica las variables en `.env.test` coincidan con `docker-compose.test.yml`.

### Seed duplica registros
El seed usa upsert por campos unique. Si se ejecuta dos veces sin reset, no duplica registros pero actualiza los existentes.
