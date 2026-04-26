# Architecture

## High-Level View

```mermaid
flowchart LR
  U[Адміністратор] --> FE[React + Vite frontend]
  FE --> RR[React Router loaders]
  RR --> API[Express API]
  API --> SVC[Service layer]
  SVC --> REPO[Repository layer]
  REPO --> DB[(SQLite)]
```

## Frontend

Frontend побудований за feature-based структурою:

- `src/app/` - root layout, router, error boundaries
- `src/features/dashboard/`
- `src/features/athletes/`
- `src/features/schedule/`
- `src/features/coaches/`
- `src/features/finances/`
- `src/features/settings/`
- `src/shared/` - загальні UI та утиліти

Ключові рішення:

- використовується `RouterProvider` і data loaders
- top-level routes lazy-loaded
- detail routes для athletes/workouts/coaches працюють як route-backed modals
- filters синхронізуються з URL через `useSearchParams`

## Backend

Backend розділений на шари:

- `server/app.ts` - конфігурація Express
- `server/routes/*` - HTTP endpoints і валідація request shape
- `server/services/*` - бізнес-правила і транзакції
- `server/repositories/*` - SQL запити
- `server/lib/*` - shared helpers, validators, errors

`/api/meta` доступний тільки поза production, щоб не світити службові деталі в демо-сценарії.

## Request Flow

```mermaid
sequenceDiagram
  participant Admin as Адміністратор
  participant UI as React UI
  participant Loader as Route Loader / Action
  participant API as Express Route
  participant Service as Service
  participant Repo as Repository
  participant DB as SQLite

  Admin->>UI: відкриває сторінку /schedule
  UI->>Loader: route loader
  Loader->>API: GET /api/workouts
  API->>Service: orchestration
  Service->>Repo: select query
  Repo->>DB: SQL
  DB-->>Repo: rows
  Repo-->>Service: mapped DTO
  Service-->>API: response data
  API-->>Loader: JSON
  Loader-->>UI: hydrated route data
```

## Why This Architecture

- простіше пояснити на захисті межі відповідальності
- loaders скорочують зайві запити на старті
- route-based URLs роблять SPA більш передбачуваним
- сервісний шар дозволяє окремо тестувати бізнес-правила
