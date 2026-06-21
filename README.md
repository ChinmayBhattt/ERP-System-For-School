# School ERP

A complete Enterprise Resource Planning system for single-school management, built with Next.js, PostgreSQL (Neon), Drizzle ORM, and Clerk authentication.

## Features

- **Core Admin** — Students, staff, classes, sections, subjects, academic years
- **Attendance** — Daily roll call, reports, teacher marking
- **Fees** — Fee heads, structures, invoicing, payment recording, dues reports
- **Exams & Grades** — Exam schedules, grade entry, report cards
- **Timetable** — Periods, weekly grid, conflict detection, teacher views
- **Parent Portal** — Attendance, grades, fees, timetable, announcements
- **Library** — Book catalog, issue/return, overdue tracking
- **Transport** — Vehicles, routes, student assignments, rosters

## Tech Stack

- Next.js 16 (App Router)
- TypeScript
- Tailwind CSS + shadcn/ui
- Drizzle ORM + Neon Postgres
- Clerk Auth
- Zod validation

## Getting Started

### 1. Install dependencies

```bash
npm install
```

### 2. Configure environment

Copy `.env.example` to `.env.local` and fill in:

- `DATABASE_URL` — Neon Postgres connection string
- `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` — From [Clerk Dashboard](https://dashboard.clerk.com)
- `CLERK_SECRET_KEY`
- `CLERK_WEBHOOK_SECRET` — For user sync webhook

### 3. Set up the database

```bash
npm run db:push
npm run db:seed
```

### 4. Configure Clerk webhook

Add a webhook endpoint in Clerk pointing to:

```
https://your-domain/api/webhooks/clerk
```

Subscribe to: `user.created`, `user.updated`, `user.deleted`

Set the first admin user's `publicMetadata.role` to `"admin"` in Clerk.

### 5. Run development server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## User Roles

| Role | Access |
|------|--------|
| admin | Full system access |
| teacher | Attendance, grades, timetable |
| staff | Fees, library, transport |
| parent | Portal (linked students only) |
| student | Portal (own record) |

## Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Start dev server |
| `npm run build` | Production build |
| `npm run db:push` | Push schema to database |
| `npm run db:seed` | Seed sample data |
| `npm run db:studio` | Open Drizzle Studio |

## Deployment

Deploy to [Vercel](https://vercel.com):

1. Connect your repository
2. Add Neon Postgres via Vercel Marketplace
3. Add Clerk integration
4. Set environment variables
5. Run `db:push` and `db:seed` against production database
# ERP-System-For-School
