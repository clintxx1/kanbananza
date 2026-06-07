# 🍌 Kanbananza

A fun, Notion-style **Kanban** todo app built with **Next.js** and **Supabase**.

- 🗂️ **Customizable columns** — create, rename, reorder, and delete lists
- 🖱️ **Drag & drop** — move cards within and across columns (and reorder columns), with optimistic UI
- ⏱️ **Time tracking** — a per-card stopwatch that measures how long you actually worked on a task (persists across refreshes)
- 🔔 **Reminders** — set a due time and get a browser notification when it's reached
- ✏️ **Full CRUD** — add / edit / delete cards and columns through a typed API

Single-user, no login (v1). All database access is funnelled through the server
using the Supabase **service-role** key, so credentials never reach the browser.

## Tech stack

| Concern        | Choice                                              |
| -------------- | --------------------------------------------------- |
| Framework      | Next.js (App Router) + TypeScript                   |
| Backend / API  | Next.js Route Handlers (`app/api/*`)                |
| Database       | Supabase (Postgres)                                 |
| Drag & drop    | `@dnd-kit`                                           |
| Data layer     | TanStack Query (optimistic updates)                 |
| UI             | Tailwind CSS v4 + Radix primitives + lucide-react   |
| Validation     | Zod                                                 |

## Prerequisites

- **Node.js 18+** (built with Node 22)
- **Docker Desktop** — only needed for the default *local* Supabase. (Skip if you use a hosted project.)

## Getting started

### 1. Install dependencies

```bash
npm install
```

### 2. Start Supabase

**Option A — Local (recommended for development).** Requires Docker running.

```bash
npx supabase start
```

This boots Postgres + the Supabase API locally and applies the migration in
`supabase/migrations/`. When it finishes, copy the printed **API URL** and
**service_role key** (or run `npx supabase status` later).

**Option B — Hosted.** Create a project at <https://supabase.com>, then apply the
schema by pasting `supabase/migrations/20260608000000_init.sql` into the SQL
Editor (or run `npx supabase db push` against a linked project). Grab the URL and
service_role key from **Project Settings → API**.

### 3. Configure environment

```bash
cp .env.local.example .env.local
```

Fill in:

```ini
SUPABASE_URL=...
SUPABASE_SERVICE_ROLE_KEY=...
```

> Both are **server-only** — they are never exposed to the browser.

### 4. Run the app

```bash
npm run dev
```

Open <http://localhost:3000>. The board seeds **To Do / In Progress / Done** on
first load — rename or delete them as you like.

To inspect the database, open Supabase Studio (local: <http://127.0.0.1:54323>).

## API

All routes return JSON. Mutations go through these handlers:

| Method & Route                | Purpose                                                          |
| ----------------------------- | --------------------------------------------------------------- |
| `GET /api/board`              | Columns (ordered) with their tasks; seeds defaults on first run |
| `POST /api/columns`           | Create a column                                                  |
| `PATCH /api/columns/:id`      | Rename / reorder a column                                        |
| `DELETE /api/columns/:id`     | Delete a column (its cards cascade)                              |
| `POST /api/tasks`             | Create a card                                                    |
| `PATCH /api/tasks/:id`        | Edit / move (`column_id` + `position`) / set reminder           |
| `DELETE /api/tasks/:id`       | Delete a card                                                    |
| `POST /api/tasks/:id/timer`   | `{ "action": "start" \| "stop" \| "reset" }`                    |

## Project structure

```
app/
  api/                  # Route Handlers (the CRUD API)
  layout.tsx, page.tsx  # shell + board page
  providers.tsx         # React Query + toaster
components/
  board/                # Board, Column, TaskCard, TaskModal, timers, reminders
  ui/                   # Button, Input, Textarea, Dialog, DropdownMenu
lib/
  api/                  # fetch client + React Query hooks
  supabase/server.ts    # service-role client (server only)
  board-move.ts         # drag-and-drop position math
  timer.ts, position.ts, types.ts, http.ts
supabase/
  migrations/           # database schema
```

## How a few things work

- **Ordering** uses a fractional `position` (a float). Dropping a card between two
  neighbors sets its position to their midpoint, so a move writes only one row.
- **Time tracking** stores accumulated `time_spent_seconds` plus a
  `timer_started_at` timestamp. Elapsed time = accumulated + (now − started), so a
  running timer survives a page refresh.

## Limitations (v1 / future work)

- Browser notifications only fire while the tab is open (no service worker / push).
- Single-user, no auth. Multi-user + per-user Row Level Security is a future step.
- No realtime multi-device sync (Supabase Realtime could be added later).
