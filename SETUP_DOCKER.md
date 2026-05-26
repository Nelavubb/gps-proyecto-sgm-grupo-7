# Guía de Entorno de Desarrollo — SGM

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


## Paso 1 — Clonar el repositorio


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

Deberías ver las 9 tablas: `rol`, `usuario`, `ticket`, `evidencia`, `asignacion`,
`historial_estado`, `validacion_cierre`, `alerta_emergencia`, `metrica`.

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
# Abrir terminal dentro del contenedor del backend
docker compose exec backend sh

# Dentro del contenedor:
npx prisma migrate dev --name nombre_del_cambio   # Nueva migración
npx prisma migrate deploy                          # Aplicar migraciones pendientes
npx prisma generate                                # Regenerar cliente
npx prisma studio                                  # Explorador visual de BD
```

---

## Flujo de trabajo con migraciones

Cuando alguien modifica el `schema.prisma`:

```bash
# 1. El desarrollador que hizo el cambio genera la migración:
docker compose exec backend npx prisma migrate dev --name descripcion_del_cambio

# 2. Commitea los archivos de migración
git add backend/prisma/migrations/
git commit -m "feat(db): descripcion del cambio"

# 3. El resto del equipo, al hacer pull, solo reinicia:
docker compose down && docker compose up
# Las migraciones pendientes se aplican automáticamente
```

---

## Solución de Problemas

### DBeaver — "password authentication failed"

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

### "port 5432 already in use"

PostgreSQL local está corriendo. Sigue las instrucciones de "Verificar conflicto de puertos" al inicio de esta guía.

---

### Error de TypeScript en `prisma.service.ts` — "Cannot find module"

El cliente Prisma no está generado localmente. Ejecuta:

```bash
cd backend
npx prisma generate
```

Luego en VS Code: `Ctrl+Shift+P` → "TypeScript: Restart TS Server".

---

### El backend falla al iniciar — "Connection refused" a la BD

La BD no terminó de inicializarse. El healthcheck debería prevenirlo, pero si ocurre:

```bash
docker compose down
docker compose up
```

Espera a ver `database system is ready to accept connections` en los logs antes de que el backend intente conectarse.

---

### Cambios en el código no se reflejan

El volumen de `node_modules` puede estar desactualizado:

```bash
docker compose down
docker compose up --build
```

---

### Error en migración al levantar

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
