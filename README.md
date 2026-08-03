# 🦷 DentalCore

DentalCore es una plataforma modular para la gestión odontológica estructurada como un monorepo que contiene:
- 🚀 **Backend (API):** NestJS, TypeScript, Prisma ORM y Biome.
- 💻 **Frontend (Web):** React, TypeScript y Vite.
- 🗄️ **Base de Datos:** PostgreSQL 16.

---

## 🛠️ Requisitos Previos

Asegúrate de tener instalados los siguientes componentes:
- **Docker** (v20.10 o superior) y **Docker Compose** (v2.0 o superior)
- **Node.js** (v26 o superior) _(opcional, solo para desarrollo local fuera de Docker)_

### ⚙️ Configuración Inicial
Crea el archivo `.env` en la raíz del proyecto con las variables de entorno requeridas por Docker Compose (`POSTGRES_USERNAME`, `POSTGRES_PASSWORD`, `POSTGRES_DATABASE`, `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`). Para producción agrega también `VITE_PUBLIC_SITE_URL` con la URL pública absoluta (por ejemplo, `https://dentalcore.xyz`); se usa al compilar los metadatos de enlaces compartidos. Las variables obligatorias se validan al levantar los contenedores.

---

## 📂 Estructura de Contenedores

El proyecto define dos entornos mediante archivos de Docker Compose:

### 1. Entorno de Desarrollo ([`docker-compose.yml`](file:///home/lobilux/Programming/ISC08A/Dental-Core/docker-compose.yml))
- Monta los directorios locales para habilitar **Hot Reload** y reflejar cambios de configuración al instante.
- Levanta automáticamente una base de datos PostgreSQL.
- Aplica migraciones con `npx prisma migrate deploy` y ejecuta el seed principal al iniciar.
- **Puertos expuestos:**
  - Frontend (Vite): `http://localhost:5173`
  - Backend (NestJS): `http://localhost:3000`
  - Base de Datos (PostgreSQL): `localhost:5432`

### 2. Entorno de Producción ([`docker-compose.prod.yml`](file:///home/lobilux/Programming/ISC08A/Dental-Core/docker-compose.prod.yml))
- Construye imágenes de producción optimizadas en múltiples etapas.
- El Frontend se compila a archivos estáticos y se sirve mediante **Nginx**.
- La base de datos PostgreSQL expone su puerto **únicamente a localhost** (`127.0.0.1:5432`) por seguridad.
- **Puertos expuestos:**
  - Frontend (Nginx): `http://localhost`
  - Backend (Node.js Prod): `http://localhost:3000`

---

## 🚀 Cómo Levantar el Proyecto

### 🧑‍💻 1. Modo Desarrollo (Local / Dev)
Para compilar y levantar todos los servicios en modo desarrollo:
```bash
docker compose up --build
```
> [!TIP]
> Si no has cambiado archivos de configuración o dependencias, puedes iniciarlo directamente con:
> ```bash
> docker compose up
> ```

### 📦 2. Modo Producción (Prod)
Para simular el entorno de producción en segundo plano:
```bash
docker compose -f docker-compose.prod.yml up --build -d
```

---

## 🗄️ Base de Datos y Prisma ORM

El backend utiliza **Prisma** como ORM para interactuar con la base de datos PostgreSQL. El esquema se encuentra en [`api/prisma/schema.prisma`](file:///home/lobilux/Programming/ISC08A/Dental-Core/api/prisma/schema.prisma).

### Comandos de Base de Datos útiles (dentro del contenedor API):
Si necesitas ejecutar comandos de Prisma de forma manual, puedes hacerlo entrando al contenedor de la API o prefijándolos con docker compose:

- **Generar cliente de Prisma:**
  ```bash
  docker compose exec api npx prisma generate
  ```
- **Aplicar migraciones pendientes:**
  ```bash
  docker compose exec api npx prisma migrate deploy
  ```
- **Crear una migración de base de datos:**
  ```bash
  docker compose exec api npx prisma migrate dev --name <nombre_migracion>
  ```
- **Ejecutar seed principal:**
  ```bash
  docker compose exec api npx prisma db seed
  ```
- **Ejecutar Prisma Studio (visor GUI de BD):**
  ```bash
  docker compose exec api npx prisma studio
  ```

### 🗄️ Backups y Estrategia de Rollback

La base de datos se respalda automáticamente cada noche a las 02:00 (servicio `backup` de `docker-compose.prod.yml`) en formato `pg_dump` custom (`postgres_backups`), con retención de 14 días.

- **Backup manual (host):**
  ```bash
  DB_CONTAINER=dental-core-postgres_database-1 scripts/backup.sh
  ```
- **Restaurar un backup** (con confirmación explícita, reemplaza la base actual):
  ```bash
  scripts/restore.sh /opt/dental-core/backups/dental-core_<timestamp>.dump
  ```
- **Rollback de una migración fallida:** restaurar el último backup bueno con `restore.sh` y, si la migración quedó marcada como aplicada en `_prisma_migrations`, usar:
  ```bash
  docker compose exec api npx prisma migrate resolve --rolled-back <nombre_migracion>
  ```
  Luego corregir el código y re-desplegar (`docker compose up -d --build`).

---

## 🎨 Calidad de Código y Formato (Biome)

El backend ha migrado de ESLint/Prettier a **Biome** para un formateo y análisis estático ultrarrápido.

### Comandos de Biome y Formateo (dentro del directorio `api`):
- **Verificar, formatear y corregir automáticamente el código (Biome + Prisma):**
  ```bash
  npm run check
  ```

---

## 📋 Tabla de Comandos de Docker

| Acción | Comando Desarrollo | Comando Producción |
| :--- | :--- | :--- |
| **Encender todo** | `docker compose up` | `docker compose -f docker-compose.prod.yml up` |
| **Encender y construir** | `docker compose up --build` | `docker compose -f docker-compose.prod.yml up --build` |
| **Detener contenedores** | `docker compose down` | `docker compose -f docker-compose.prod.yml down` |
| **Limpiar volúmenes y huérfanos** | `docker compose down -v --remove-orphans` | `docker compose -f docker-compose.prod.yml down -v --remove-orphans` |
| **Ver logs en tiempo real** | `docker compose logs -f` | `docker compose -f docker-compose.prod.yml logs -f` |
