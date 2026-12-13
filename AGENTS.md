<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# PizzaHub client

Single-package Next.js 16 (App Router) + React 19 + Tailwind v4 + shadcn/ui + better-auth/MongoDB app.

## Commands

- `npm run dev` — dev server on :3000.
- `npm run build` / `npm start`.
- `npm run lint` — ESLint 10 flat config (`eslint`, no path args).
- `npm run typecheck` — `tsc --noEmit`.
- `npm run format` — Prettier on `**/*.{ts,tsx}` only.
- No test framework or CI; verify changes with typecheck + lint + build.

## Layout

- `@/*` maps to the repo root, not `src/`; there is no `src/` directory.
- `app/` holds routes; auth API is `app/api/auth/[...all]/route.ts` (`toNextJsHandler`).
- `components/ui/` = shadcn components, `components/` = app components, plus `hooks/`, `lib/`.
- `app/globals.css` is the Tailwind v4 CSS-first config; there is no `tailwind.config`.

## Auth / MongoDB

- Server: `lib/auth.ts`. Client: `lib/auth-client.ts` (exports `signIn`, `signUp`, `useSession`).
- Mongo is hardcoded to `mongodb://localhost:27017/database` in `lib/auth.ts`; local MongoDB must be running. `BETTER_AUTH_SECRET` / `BETTER_AUTH_URL` in `.env` are not read by the auth config yet.
- Client `baseURL` is hardcoded to `http://localhost:3000`. `app/sign-in` and `app/sign-up` are stubs.

## Conventions

- Prettier: no semicolons, double quotes, `es5` trailing commas; Tailwind classes sorted via `cn`/`cva`.
- Import `cn` from `@/lib/utils` (re-exported from the `cn` package), not clsx/tailwind-merge.
- shadcn components are built on `@base-ui/react` (not Radix), style `base-nova`; add via `npx shadcn@latest add <name>`.
- `CLAUDE.md` imports `@AGENTS.md`; keep this file as the source of truth.
