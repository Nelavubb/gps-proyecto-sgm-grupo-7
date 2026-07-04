# Arquitectura — SGM (Sistema de Gestión de Mantenimiento)

Documento de referencia de la arquitectura del proyecto. Los diagramas usan
[Mermaid](https://mermaid.js.org/) y se renderizan automáticamente en GitHub.

---

## 1. Vista general (alto nivel)

```mermaid
flowchart LR
    subgraph Client["🖥️ Navegador"]
        FE["Frontend SPA<br/>React + Vite + Tailwind"]
    end

    subgraph Server["🐳 Docker Compose"]
        BE["Backend API<br/>NestJS + TypeScript"]
        DB[("PostgreSQL 16")]
    end

    FE -- "HTTP / REST<br/>Cookie HttpOnly (JWT)" --> BE
    BE -- "Prisma ORM" --> DB

    CI["GitHub Actions<br/>(lint + reglas de PR)"] -.-> Server
```

**Flujo de autenticación actual:**
El frontend envía credenciales → el backend valida, firma un JWT y lo devuelve
en una **cookie `HttpOnly`** (`token`) → las siguientes peticiones viajan con la
cookie y el `JwtAuthGuard` protege las rutas privadas.

---

## 2. Monorepo (workspaces pnpm)

```
gps-proyecto-sgm-grupo-7/
├── backend/          # API NestJS
│   ├── src/
│   │   ├── auth/         # Login, registro, JWT, guards (ÚNICO módulo funcional)
│   │   ├── prisma/       # PrismaService + módulo
│   │   ├── common/       # Helpers (resolutor de UUID)
│   │   ├── app.module.ts
│   │   └── main.ts
│   ├── prisma/
│   │   ├── schema.prisma # Modelo de datos COMPLETO
│   │   └── migrations/
│   └── test/            # e2e
├── frontend/         # SPA React
│   └── src/
│       ├── pages/       # LoginPage, DashboardPage
│       ├── components/   # Button, Input, Icon, ProfileCard, Protected/PublicRoute
│       ├── store/        # authStore (Zustand persistido)
│       ├── services/     # authService
│       ├── hooks/        # useLogin
│       ├── lib/          # axios
│       └── schemas/      # validación (login)
├── .github/workflows/  # CI: linters + bloqueo de PRs fuera de dev
├── docker-compose.yml
└── pnpm-workspace.yaml
```

---

## 3. Arquitectura del backend (NestJS por capas)

```mermaid
flowchart TD
    subgraph AuthModule["AuthModule"]
        Ctrl["AuthController<br/>/auth/register · /login · /logout · /me"]
        Svc["AuthService<br/>registerUser · validateUser · login"]
        Guard["JwtAuthGuard + JwtStrategy"]
        DTO["DTOs + validación<br/>LoginDto · RegisterUserDto"]
    end

    PrismaSvc["PrismaService"]
    DBx[("PostgreSQL")]

    Ctrl --> Svc
    Ctrl --> Guard
    Ctrl --> DTO
    Svc --> PrismaSvc
    PrismaSvc --> DBx
    Svc -- "bcrypt (hash/compare)<br/>JWT sign" --> Svc
```

**Responsabilidades:**
- **Controller** — expone endpoints HTTP, setea/limpia la cookie `token`.
- **Service** — lógica de negocio: hash bcrypt, validación de credenciales, firma JWT.
- **Guard / Strategy** — protege rutas leyendo y verificando el JWT.
- **PrismaService** — acceso único a la base de datos vía Prisma Client.

---

## 4. Arquitectura del frontend (React)

```mermaid
flowchart TD
    App["App.tsx<br/>(BrowserRouter)"]
    App --> Pub["PublicRoute → /login"]
    App --> Prot["ProtectedRoute → /dashboard"]

    Pub --> Login["LoginPage"]
    Prot --> Dash["DashboardPage"]

    Login --> Hook["useLogin"]
    Hook --> AuthSvc["authService"]
    AuthSvc --> Axios["lib/axios"]
    Axios -- "REST + cookie" --> Backend["Backend API"]

    Login -. actualiza .-> Store["authStore (Zustand + persist 'sgm-auth')"]
    Prot -. lee sesión .-> Store
```

---

## 5. Modelo de datos (Prisma / PostgreSQL)

```mermaid
erDiagram
    ROL ||--o{ USUARIO : tiene
    USUARIO ||--o{ TICKET : "crea / administra / atiende"
    ESTADO_TICKET ||--o{ TICKET : clasifica
    PRIORIDAD_TICKET ||--o{ TICKET : "define SLA"
    CATEGORIA_INCIDENTE ||--o{ TICKET : categoriza

    TICKET ||--o{ EVIDENCIA : adjunta
    TICKET ||--o{ HISTORIAL_TICKET : audita
    TICKET ||--o{ COMENTARIO_TICKET : recibe
    TICKET ||--o{ ASIGNACION_TICKET : registra
    TICKET ||--o| VALIDACION_CIERRE : "cierra (1:1)"

    USUARIO ||--o{ EVIDENCIA : sube
    USUARIO ||--o{ COMENTARIO_TICKET : escribe
    USUARIO ||--o{ ASIGNACION_TICKET : "recibe (técnico)"
    USUARIO ||--o{ VALIDACION_CIERRE : valida
```

> Patrón de identificadores: cada entidad usa un `id` autoincremental **interno**
> para las FK y un `uuid` **público** que se expone en la API/URLs.

---

## 6. Infraestructura y despliegue

```mermaid
flowchart LR
    subgraph Compose["docker-compose.yml"]
        direction TB
        dbc["sgm_db<br/>postgres:16-alpine<br/>(healthcheck pg_isready)"]
        bec["sgm_backend<br/>prisma migrate + seed<br/>+ start:dev :3000"]
        bec -- depends_on: healthy --> dbc
    end

    fec["frontend :5173<br/>(servicio comentado — se corre local)"]

    fec -.-> bec
```

**CI (GitHub Actions):**
- `backend-ci-linter.yml` y `frontend-ci-linter.yml` — linters por workspace.
- `block-non-dev-prs.yml` — bloquea PRs que no apunten a `dev`.

**Modelo de ramas:** `feature/*` → PR a `dev` (con review) → `dev` → `main` (producción, bloqueada).

---

## 7. Estado de implementación

| Área | Estado |
|------|--------|
| Modelo de datos (schema.prisma) | ✅ Completo |
| Autenticación (backend + frontend) | ✅ Implementada |
| Infra Docker + CI | ✅ Operativa (frontend en compose pendiente) |
| CRUD de Tickets | ⛔ Pendiente |
| Asignaciones / Evidencias / Comentarios | ⛔ Pendiente |
| Historial / Validación de cierre / SLA | ⛔ Pendiente |
| Dashboard funcional | ⛔ Pendiente |
```
