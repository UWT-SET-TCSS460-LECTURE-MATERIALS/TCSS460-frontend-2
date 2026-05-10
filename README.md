# TCSS 460 — Frontend 2

**University of Washington Tacoma — School of Engineering and Technology**
**TCSS 460: Client/Server Programming for Internet Applications**

In-class demonstration code for **Next.js + authenticated APIs + modern forms**, building on the React fundamentals from `TCSS460-frontend-1`. This app:

- consumes the public `GET /v2/messages` from `TCSS460-backend-3`,
- signs in against `auth-squared` over OIDC and posts to `POST /v2/messages` with the issued access token,
- introduces forms with **React Hook Form + Zod**,
- exposes a `/debug` page that verifies the access token against the issuer's JWKS.

## Learning Objectives

- Next.js App Router fundamentals (layouts, route groups, client vs. server components)
- OIDC / OAuth2 authorization-code flow via Auth.js v5 (the modern NextAuth)
- Audience-scoped access tokens and `Bearer`-authenticated API calls
- Modern form handling with `react-hook-form` + `zod` validation
- Switching between local and deployed backends with environment variables

## Quick Start

### Prerequisites

- **Node.js 22+** (LTS)
- A running `TCSS460-backend-3` (locally on `:3001` or the deployed reference)
- An `auth-squared` client and audience that match the env vars below

### Install & Run

```bash
git clone <this-repo>
cd TCSS460-frontend-2
npm install
cp .env.example .env.local
# edit .env.local — fill in AUTH_SECRET and AUTH_TCSS460_CLIENT_SECRET
npm run dev
```

Open <http://localhost:3000>.

### Running `backend-3` Locally

This frontend talks to `TCSS460-backend-3`. The default `NEXT_PUBLIC_API_BASE_URL`
is `http://localhost:3001`, so out of the box the app expects backend-3 to be
running locally. If you'd rather hit the deployed reference, see
[Switching Backends](#switching-backends) below — you can skip this section.

To run it locally:

```bash
# In a sibling directory to this repo
git clone <backend-3-repo-url>
cd TCSS460-backend-3
npm install

# Backend-3 ships a working .env.example for SP26 — copy it and you're done.
cp .env.example .env

# Start Postgres in Docker, run migrations, generate the Prisma client, seed:
npm run db:setup

# Start the dev server on :3001
npm run dev
```

You'll need **Docker Desktop** running for `db:setup` (it spins up a Postgres
container). Verify the API is up by hitting <http://localhost:3001/health> —
it should return `{ ok: true }`.

The public `GET /v2/messages` route works without a token, so `/messages` and
the public list will populate as soon as backend-3 is up. Authenticated routes
(`POST /v2/messages`, `DELETE /v2/messages/:id`) require sign-in through
`auth-squared` — those depend on the `AUTH_*` env vars in `.env.local`, not on
backend-3 directly.

See [`TCSS460-backend-3/README.md`](../TCSS460-backend-3) for the full backend
setup, including how to mint test tokens with `curl`.

### Scripts

| Script                            | Purpose                              |
| --------------------------------- | ------------------------------------ |
| `npm run dev`                     | Next.js dev server with Fast Refresh |
| `npm run build`                   | Production build (`next build`)      |
| `npm run start`                   | Serve the production build           |
| `npm run lint` / `lint:fix`       | ESLint                               |
| `npm run typecheck`               | `tsc --noEmit`                       |
| `npm run format` / `format:check` | Prettier                             |

## Switching Backends

The app talks to `backend-3` via `NEXT_PUBLIC_API_BASE_URL`. To switch between
your local backend and the deployed reference, edit `.env.local`:

```
# Local
NEXT_PUBLIC_API_BASE_URL=http://localhost:3001

# Remote
NEXT_PUBLIC_API_BASE_URL=https://tcss-460-backend-3.onrender.com
```

`NEXT_PUBLIC_*` vars are baked into the client bundle at build time — restart
`npm run dev` after changing the value.

## Routes

The app intentionally demonstrates three auth-gating patterns side by side
(see `CLAUDE.md` → Routing for the full discussion):

| Path                  | Auth required        | What it does                                                                   |
| --------------------- | -------------------- | ------------------------------------------------------------------------------ |
| `/`                   | No (server redirect) | Splash; signed-in users are redirected to `/dashboard`                         |
| `/messages`           | No                   | `GET /v2/messages` — public read-only list                                     |
| `/messages/[id]`      | No                   | `GET /v2/messages/:id` — single-message detail (dynamic route param demo)      |
| `/dashboard`          | Yes (middleware)     | Landing tiles (Read / Send / Profile / Debug)                                  |
| `/messages/view`      | Yes (middleware)     | `GET /v2/messages?priority=…` + delete on your own rows                        |
| `/messages/view/[id]` | Yes (middleware)     | Authenticated detail view — sibling of `/messages/[id]` inside dashboard shell |
| `/messages/send`      | Yes (middleware)     | `POST /v2/messages` — RHF + Zod form                                           |
| `/debug`              | Yes (middleware)     | Decoded session tokens + JWKS verify                                           |
| `/profile`            | Yes (per-page)       | `await auth()` demo — outside the `(dashboard)` group                          |
| `/api/auth/*`         | —                    | Auth.js v5 route handlers (sign-in, callback, session)                         |

## Tech Stack

- **Next.js 15** (App Router)
- **React 19**
- **Auth.js v5** (`next-auth@5`) — custom OIDC provider against `auth-squared`
- **Material UI v7** (with `@mui/material-nextjs` for App Router SSR)
- **React Hook Form 7** + **Zod 4** (via `@hookform/resolvers`)
- **jose 6** — JWKS-based access-token verification on `/debug`
- **TypeScript 5.9**

## Project Structure

<!-- cspell:ignore nextauth -->

```
src/
├── middleware.ts                    # Auth.js v5 — gates the (dashboard) routes
├── app/
│   ├── layout.tsx                   # Root layout (ThemeRegistry + SessionProvider)
│   ├── page.tsx                     # Splash (redirects signed-in users to /dashboard)
│   ├── not-found.tsx                # 404
│   ├── api/auth/[...nextauth]/      # Auth.js v5 handlers
│   ├── messages/                    # Public read-only messages
│   │   ├── layout.tsx               # PublicShell wrapper
│   │   ├── page.tsx                 # GET /v2/messages — public list
│   │   └── [id]/                    # Single-message detail (dynamic param)
│   │       ├── page.tsx             # GET /v2/messages/:id — server component
│   │       ├── loading.tsx          # Suspense fallback during server fetch
│   │       └── not-found.tsx        # Route-scoped 404 when notFound() is called
│   ├── profile/page.tsx             # Per-page `await auth()` demo
│   └── (dashboard)/                 # Signed-in area, gated by middleware.ts
│       ├── layout.tsx               # DashboardShell wrapper
│       ├── dashboard/page.tsx       # Landing tiles (Read / Send / Profile / Debug)
│       ├── messages/
│       │   ├── view/page.tsx        # GET /v2/messages — filter + delete on own rows
│       │   ├── view/[id]/           # Authenticated detail (sibling of /messages/[id])
│       │   │   ├── page.tsx
│       │   │   ├── loading.tsx
│       │   │   └── not-found.tsx
│       │   └── send/page.tsx        # POST /v2/messages — RHF + Zod
│       └── debug/page.tsx           # Token panels + JWKS verify
├── components/
│   ├── DashboardShell.tsx           # Full AppBar (signed-in nav)
│   ├── PublicShell.tsx              # Lean AppBar (logo + sign-in CTA)
│   ├── ThemeRegistry.tsx            # MUI App Router SSR cache
│   ├── Providers.tsx                # NextAuth SessionProvider
│   ├── SignInButton.tsx             # signIn('tcss460')
│   ├── SignOutButton.tsx            # signOut()
│   ├── HomeSignInButton.tsx         # Big primary Sign-In CTA for the splash
│   ├── PrioritySelector.tsx         # MUI ToggleButtonGroup over Priority
│   ├── PriorityAvatar.tsx           # Colored avatar for a Priority value
│   ├── MessageListItem.tsx          # Row (links to /messages/[id]) + delete on own messages
│   ├── MessagesList.tsx             # Filter + list + states (used by both views)
│   ├── MessageSendForm.tsx          # RHF + Zod form (client child of /send)
│   ├── MessageDetailContent.tsx     # Shared layout for both detail pages
│   ├── MessageDetailActions.tsx     # Client child of detail pages (author-only delete)
│   ├── TokenPanel.tsx               # Decoded JWT view (used by /debug)
│   └── Logo.tsx
├── hooks/
│   ├── useMessages.ts               # GET /v2/messages with priority + reload
│   ├── useMyLocalUserId.ts          # access-token sub → backend-3 numeric id
│   └── usePriorityFilter.ts         # priority filter ↔ ?priority= URL searchParam
├── lib/
│   ├── auth.ts                      # Auth.js v5 config (OIDC against auth-sq)
│   ├── api.ts                       # apiGet (public) + apiAuthed (Bearer)
│   ├── schemas.ts                   # Zod CreateMessageSchema
│   └── jwt.ts                       # decodeJwt + formatExp
├── theme/index.ts                   # MUI createTheme — single source of truth
├── types/
│   ├── message.ts                   # Message + MessagesListResponse
│   ├── priority.ts                  # Priority union (1 | 2 | 3)
│   └── next-auth.d.ts               # Session augmentation (accessToken, idToken)
└── config/index.ts                  # APP_CONFIG (course info, route paths)
```

## Conventions

- **`request`/`response`** spelled out wherever it appears (matches the BE repos).
- **`'use client'`** at the top of any component using hooks, MUI theming, or
  browser-only APIs. Server components are the default.
- **`@/*` import alias** maps to `./src/*` (`tsconfig.json`).
- **MUI styling:** prefer the `sx` prop. Theme tokens (`primary.dark`,
  `secondary.main`) over raw hex.
- **Single quotes**, **2-space indent**, **trailing commas (es5)**,
  **`singleAttributePerLine`**, **`printWidth: 100`** — see `.prettierrc.json`.

## Course Resources

- **Course:** TCSS 460 — Client/Server Programming
- **Instructor:** Charles Bryan
- **Institution:** University of Washington Tacoma — SET

---

_Educational repository._
