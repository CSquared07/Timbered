# Timbered

Community woodworking and DIY project discovery. Next.js 14, TypeScript, Supabase (Postgres).

## Status
Built: Home, Discover (search + filters + sort, from the database), Project pages. Also built: accounts, My Workshop (tools, supplies, lumber), Project Finder, project upload form (Create), shared tool/supply catalog, and an admin review page. Placeholder pages: Marketplace, Community.
Login: email + password signup, login, logout, password reset, and an account page (username, display name, experience, bio). Uses Supabase Auth with cookie sessions (`@supabase/ssr`).
Not built yet: workshop inventory, matching, uploads, payments.

## Setup
1. Copy `.env.local.example` to `.env.local` (values are public keys only).
2. `npm install` then `npm run dev` (http://localhost:3000).
3. Database changes live in `supabase/migrations/`. Run them in order in the Supabase SQL Editor.

## Rules
- Never commit `.env.local`. Never put a service_role or secret key in this repo.
- Demo projects have `is_demo = true` and are labelled in the UI.
