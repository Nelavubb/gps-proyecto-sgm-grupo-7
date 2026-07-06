# 🚀 Guía de Entorno de Desarrollo — SGM

Guía paso a paso para que cualquier miembro del equipo levante el proyecto completo
(Base de datos PostgreSQL + Backend NestJS) usando Docker.

---

## Requisitos Previos

Antes de comenzar, asegúrate de tener instalado en tu máquina:

| Herramienta | Versión mínima | Verificar con |
|---|---|---|
| [Docker Desktop](https://www.docker.com/products/docker-desktop/) | 4.x | `docker --version` |
| [Node.js](https://nodejs.org/) | 18.x | `node --version` |
| [pnpm](https://pnpm.io/installation) | 8.x | `pnpm --version` |
| [Git](https://git-scm.com/) | cualquiera | `git --version` |

> **Windows:** Asegúrate de que Docker Desktop esté corriendo antes de ejecutar cualquier comando.

---

## ⚠️ Antes de empezar — Verificar conflicto de puertos

Este es el error más común. Si tienes **PostgreSQL instalado localmente** en tu máquina, entrará en conflicto con el contenedor Docker porque ambos usan el puerto `5432`.

Verifica si tienes PostgreSQL local corriendo:

```bash
netstat -ano | findstr :5432
```

Si aparece más de un proceso escuchando en ese puerto, tienes un conflicto. Solución:

**Windows — Detener PostgreSQL local (requiere PowerShell como Administrador):**
```bash
# Primero encuentra el nombre exacto del servicio
net start | findstr -i "postgres"

# Detenerlo (reemplaza XX con tu versión, ej: 16, 17)
net stop postgresql-x64-XX

# Deshabilitar inicio automático para que no vuelva a interferir
sc config postgresql-x64-XX start= disabled
```

> Si necesitas volver a usar tu PostgreSQL local para otro proyecto:
> ```bash
> sc config postgresql-x64-XX start= auto
> net start postgresql-x64-XX
> ```

**Mac/Linux — Detener PostgreSQL local:**
```bash
brew services stop postgresql
# o
sudo systemctl stop postgresql
```

---

## Paso 1 — Clonar el repositorio

```bash
git clone https://github.com/tu-org/gps-proyecto-sgm-grupo-7.git
cd gps-proyecto-sgm-grupo-7
```

---

## Paso 2 — Configurar las variables de entorno

El proyecto usa un archivo `.env` en la **raíz del monorepo** que Docker Compose lee automáticamente. Este archivo **no se sube al repositorio** por seguridad.

```bash
# Desde la raíz del repositorio
cp .env.example .env
```

El `.env` ya tiene los valores correctos para desarrollo. No necesitas modificar nada.

```env
# Contenido del .env raíz
POSTGRES_USER=sgm_user
POSTGRES_PASSWORD=sgm_password_dev
POSTGRES_DB=sgm_db
POSTGRES_HOST_AUTH_METHOD=md5

DATABASE_URL="postgresql://sgm_user:sgm_password_dev@db:5432/sgm_db?schema=public"
NODE_ENV=development
PORT=3000
```

> ⚠️ **Importante:** El `HOST` en `DATABASE_URL` es `db` (no `localhost`).
> Dentro de Docker los servicios se comunican por su nombre definido en
> `docker-compose.yml`. Solo DBeaver usa `localhost` porque se conecta desde fuera.

---

## Paso 3 — Generar el cliente Prisma localmente

Este paso es necesario para que VS Code no marque errores en el código:

```bash
cd backend
npx prisma generate
cd ..
```

> Este comando genera el cliente en `node_modules/.prisma/client`. No se commitea
> porque cada máquina lo genera desde el schema.

---

## Paso 4 — Levantar todos los servicios

Desde la **raíz del repositorio**:

```bash
docker compose up --build
```

Este comando hace automáticamente:

1. Construir la imagen del backend
2. Levantar PostgreSQL y esperar a que esté listo (healthcheck)
3. Generar el cliente Prisma dentro del contenedor
4. Ejecutar `prisma migrate deploy` para crear las tablas
5. Iniciar NestJS en modo desarrollo con hot reload

Cuando veas esto en los logs, todo está funcionando:

```
sgm_db      | database system is ready to accept connections
sgm_backend | [NestJS] Nest application successfully started
```

---

## Paso 5 — Verificar que funciona

| Servicio | URL/Puerto | Descripción |
|---|---|---|
| Backend (NestJS) | http://localhost:3000 | API REST |
| PostgreSQL | localhost:5432 | Conexión desde DBeaver |

### Verificar las tablas desde terminal

```bash
docker compose exec db psql -U sgm_user -d sgm_db -c "\dt"
```

Deberías ver las 11 tablas: `rol`, `usuario`, `ticket`, `evidencia`, `asignacion_ticket`,
`historial_ticket`, `comentario_ticket`, `validacion_cierre`, `estado_ticket`,
`prioridad_ticket`, `categoria_incidente`.

### Conectar DBeaver al contenedor

1. Nueva conexión → PostgreSQL
2. Usa estos datos:

| Campo | Valor |
|---|---|
| Host | `localhost` |
| Port | `5432` |
| Database | `sgm_db` |
| Username | `sgm_user` |
| Password | `sgm_password_dev` |

> Si DBeaver falla con "password authentication failed", ve a la sección
> de troubleshooting más abajo.

---

## Comandos del día a día

Todos desde la **raíz del repositorio**:

```bash
# Levantar sin reconstruir (uso diario)
docker compose up

# Levantar en segundo plano
docker compose up -d

# Ver logs en tiempo real
docker compose logs -f

# Ver logs solo del backend
docker compose logs -f backend

# Detener todo (conserva los datos de la BD)
docker compose down

# Detener y ELIMINAR los datos de la BD (reset completo)
docker compose down -v

# Reconstruir imagen (después de cambios en Dockerfile o dependencias)
docker compose up --build
```

---

## Comandos de Prisma

```bash
# Regenerar el cliente Prisma localmente (desde backend/)
cd backend && npx prisma generate

# Verificar estado de migraciones (dentro del contenedor)
docker compose exec backend npx prisma migrate status

# Aplicar migraciones pendientes (dentro del contenedor)
docker compose exec backend npx prisma migrate deploy

# Explorador visual de BD (dentro del contenedor)
docker compose exec backend npx prisma studio
```

---

## Flujo de trabajo con migraciones

> ⚠️ **Importante:** El contenedor Docker tiene `CI=true` que bloquea `prisma migrate dev`
> (comando interactivo). El proceso correcto para crear migraciones tiene dos pasos.

### Cuando modificas el `schema.prisma` y necesitas crear una migración

**Paso 1 — Crear la migración sin aplicarla (dentro del contenedor):**
```bash
# Abrir terminal en Docker Desktop → contenedor sgm_backend → ícono >_
# O desde terminal:
docker compose exec -it backend sh

# Dentro del contenedor — crea el archivo SQL pero NO lo aplica aún
npx prisma migrate dev --name nombre_descriptivo --create-only
```

> El nombre debe ser descriptivo y sin espacios ni `/`. Ejemplos:
> `add_campo_usuario`, `create_tabla_notificacion`, `modify_ticket_estado`

**Paso 2 — Aplicar la migración:**
```bash
# Dentro del mismo contenedor
npx prisma migrate deploy
```

**Paso 3 — Regenerar el cliente localmente:**
```bash
# En tu máquina local, desde backend/
cd backend
npx prisma generate
```

**Paso 4 — Commitear los archivos generados:**
```bash
git add backend/prisma/migrations/
git commit -m "feat(db): descripcion del cambio"
git push
```

---

### Cuando recibes una migración de un compañero (git pull)

Las migraciones se aplican **automáticamente** al levantar Docker:

```bash
git pull
docker compose down && docker compose up
```

Si por algún motivo necesitas aplicarlas manualmente:
```bash
docker compose exec backend npx prisma migrate deploy
```

---

### Verificar el estado de las migraciones

```bash
docker compose exec backend npx prisma migrate status
```

La salida correcta es:
```
✔ Database schema is up to date!
```

Si ves migraciones pendientes (`○ nombre_migracion — not applied`), ejecuta `migrate deploy`.

---

### Reset completo de la base de datos

Cuando necesitas empezar desde cero (ej. el schema cambió mucho y hay conflictos):

```bash
# Desde la raíz del monorepo
docker compose down -v        # Elimina contenedores Y volúmenes (borra todos los datos)
docker volume prune -f        # Limpia volúmenes huérfanos
docker compose up --build     # Reconstruye y aplica todas las migraciones desde cero
```

> ⚠️ `docker compose down -v` elimina TODOS los datos de la BD. Úsalo solo en desarrollo.

---

## Solución de Problemas

### ❌ "Prisma Migrate has detected that the environment is non-interactive"

El contenedor tiene `CI=true` que bloquea `prisma migrate dev`. Usa el proceso de dos pasos:

```bash
# Dentro del contenedor (Docker Desktop → sgm_backend → ícono >_)
npx prisma migrate dev --name nombre_migracion --create-only  # Crea el SQL
npx prisma migrate deploy                                       # Lo aplica
```

---

### ❌ DBeaver — "password authentication failed"

Casi siempre es por una de estas causas:

**Causa 1: Tienes PostgreSQL local corriendo en el mismo puerto.**
```bash
netstat -ano | findstr :5432
```
Si ves dos procesos, sigue las instrucciones de "Verificar conflicto de puertos" al inicio de esta guía.

**Causa 2: DBeaver tiene la contraseña vieja en caché.**
1. Abre la configuración de la conexión en DBeaver
2. Desmarca "Save password"
3. Borra el campo contraseña
4. Click "Probar conexión" — escribe `sgm_password_dev` en el popup
5. Si conecta, vuelve a marcar "Save password"

**Causa 3: El volumen de PostgreSQL fue creado con credenciales distintas.**
```bash
docker compose down -v      # Elimina volúmenes
docker volume prune -f      # Limpia volúmenes huérfanos
docker compose up --build   # Reinicializa PostgreSQL desde cero
```

---

### ❌ "port 5432 already in use"

PostgreSQL local está corriendo. Sigue las instrucciones de "Verificar conflicto de puertos" al inicio de esta guía.

---

### ❌ Error de TypeScript en `prisma.service.ts` — "Cannot find module"

El cliente Prisma no está generado localmente. Ejecuta:

```bash
cd backend
npx prisma generate
```

Luego en VS Code: `Ctrl+Shift+P` → "TypeScript: Restart TS Server".

---

### ❌ El backend falla al iniciar — "Connection refused" a la BD

La BD no terminó de inicializarse. El healthcheck debería prevenirlo, pero si ocurre:

```bash
docker compose down
docker compose up
```

Espera a ver `database system is ready to accept connections` en los logs antes de que el backend intente conectarse.

---

### ❌ Cambios en el código no se reflejan

El volumen de `node_modules` puede estar desactualizado:

```bash
docker compose down
docker compose up --build
```

---

### ❌ "Cannot find module 'nodemailer'" (u otra dependencia) / "Cannot find type definition file for 'node'"

Aunque hagas `docker compose up --build`, los `node_modules` de los contenedores viven en
**volúmenes anónimos** (`/app/node_modules`, `/app/backend/node_modules`, `/app/frontend/node_modules`)
que **no se recrean** con `--build`. Si una dependencia se agregó al `package.json` después de que
el volumen se creó por primera vez, el volumen viejo tapa el `node_modules` de la imagen nueva y el
backend falla al compilar con errores tipo `Cannot find module 'nodemailer'`.

> ⚠️ **NO** lo arregles con `pnpm install` dentro del contenedor en caliente
> (`docker compose exec backend pnpm install`). Eso deja el `node_modules` inconsistente y suele
> derivar en un segundo error: `Cannot find type definition file for 'node'`.

**Arreglo correcto** — recrear los volúmenes desde cero (la BD se re-siembra sola con el seed):

```bash
docker compose down -v
docker compose up -d
```

---

### ❌ Error en migración al levantar

```bash
# Ver el error completo
docker compose logs backend

# Si necesitas reset completo de BD
docker compose down -v
docker compose up --build
```

---

## Estructura de Servicios Docker

```
docker-compose.yml
├── db (PostgreSQL 16 Alpine)
│   ├── Puerto: 5432
│   ├── Usuario: sgm_user
│   ├── BD: sgm_db
│   ├── Datos persistidos en volumen: postgres_data
│   └── Healthcheck activo — el backend espera que esté listo
│
└── backend (NestJS)
    ├── Puerto: 3000
    ├── Depende de: db (espera healthcheck)
    ├── Hot reload activo
    ├── prisma generate al iniciar
    └── prisma migrate deploy al iniciar
```

---

## Notas técnicas importantes

**¿Por qué el cliente Prisma va en `node_modules/.prisma/client`?**
Prisma 7 cambia la forma en que genera el cliente. Al apuntar el output a `node_modules`,
Docker puede protegerlo con el volumen `/app/backend/node_modules` y el volumen general
`.:/app` no lo sobreescribe.

**¿Por qué `DATABASE_URL` usa `db` como host y no `localhost`?**
Dentro de Docker, los servicios se comunican entre sí por el nombre definido en
`docker-compose.yml`. `localhost` dentro del contenedor del backend se refiere al
propio contenedor, no al contenedor de la BD.

**¿Por qué las variables van en el `.env` raíz?**
Docker Compose lee automáticamente el `.env` de la carpeta donde se ejecuta
(la raíz del monorepo). Centralizar ahí evita duplicar variables entre servicios
y permite la interpolación `${VARIABLE}` en el `docker-compose.yml`.

---

*Documentación generada para SGM — Sistema de Gestión de Mantenimiento Integral v1.0*
