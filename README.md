# 🦷 DentalCore

DentalCore es una plataforma modular para la gestión odontológica. El proyecto está estructurado como un monorepo que contiene:
- 🚀 **Backend (API):** Construido con [NestJS](file:///home/lobilux/Programming/ISC08A/Dental-Core/api) y TypeScript.
- 💻 **Frontend (Web):** Una aplicación moderna e interactiva construida con [React + TypeScript + Vite](file:///home/lobilux/Programming/ISC08A/Dental-Core/web).

---

## 🛠️ Requisitos Previos

Asegúrate de tener instalados los siguientes componentes en tu sistema:
- **Docker** (versión 20.10 o superior)
- **Docker Compose** (versión 2.0 o superior)

---

## 📂 Estructura de Contenedores

El proyecto cuenta con dos entornos definidos mediante archivos de Docker Compose:

1. **Entorno de Desarrollo:** [`docker-compose.yml`](file:///home/lobilux/Programming/ISC08A/Dental-Core/docker-compose.yml)
   - Monta los volúmenes del código fuente (`src`) para permitir **Hot Reload** (recarga en vivo).
   - Utiliza la etapa `builder` de las imágenes de Docker.
   - **Puertos expuestos:**
     - API (NestJS): `http://localhost:3000`
     - Web (Vite + React): `http://localhost:5173`

2. **Entorno de Producción:** [`docker-compose.prod.yml`](file:///home/lobilux/Programming/ISC08A/Dental-Core/docker-compose.prod.yml)
   - Construye las imágenes de producción optimizadas.
   - La API corre en Node.js en modo producción sin dependencias de desarrollo.
   - El Frontend se compila a archivos estáticos y es servido de forma ultra rápida usando **Nginx**.
   - **Puertos expuestos:**
     - API: `http://localhost:3000`
     - Web (Nginx): `http://localhost`

---

## 🚀 Cómo Levantar el Proyecto

### 🧑‍💻 1. Modo Desarrollo (Local / Dev)

Para levantar el proyecto en modo desarrollo con recarga en tiempo real, ejecuta el siguiente comando en la raíz del proyecto:

```bash
docker compose up --build
```

> [!TIP]
> Si no necesitas reconstruir las imágenes (por ejemplo, si no has modificado archivos como `package.json` o los `Dockerfile`), puedes levantarlo directamente con:
> ```bash
> docker compose up
> ```

Una vez levantados los contenedores, puedes acceder a:
- 💻 **Frontend:** [http://localhost:5173](http://localhost:5173)
- 🚀 **Backend:** [http://localhost:3000](http://localhost:3000)

---

### 📦 2. Modo Producción (Prod)

Para simular o desplegar el entorno de producción, ejecuta el comando indicando el archivo de producción correspondiente:

```bash
docker compose -f docker-compose.prod.yml up --build -d
```

> [!NOTE]
> El flag `-d` (detached mode) ejecutará los contenedores en segundo plano.

Una vez levantados los contenedores en producción, puedes acceder a:
- 💻 **Frontend (Nginx):** [http://localhost](http://localhost)
- 🚀 **Backend (Node.js Prod):** [http://localhost:3000](http://localhost:3000)

---

## 📋 Comandos Útiles de Docker

A continuación, una lista de comandos frecuentes para administrar los contenedores:

| Acción | Comando Desarrollo | Comando Producción |
| :--- | :--- | :--- |
| **Encender todo** | `docker compose up` | `docker compose -f docker-compose.prod.yml up` |
| **Encender y construir** | `docker compose up --build` | `docker compose -f docker-compose.prod.yml up --build` |
| **Detener contenedores** | `docker compose down` | `docker compose -f docker-compose.prod.yml down` |
| **Limpiar volúmenes y huérfanos** | `docker compose down -v --remove-orphans` | `docker compose -f docker-compose.prod.yml down -v --remove-orphans` |
| **Ver logs en tiempo real** | `docker compose logs -f` | `docker compose -f docker-compose.prod.yml logs -f` |
