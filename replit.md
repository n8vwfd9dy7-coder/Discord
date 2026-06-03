# SCW Preseason Bot

A Discord league management bot for SCW Preseason — handles crews, rosters, match results, strikes, and suspensions.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server + Discord bot (port 5000)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- Required env secrets: `DATABASE_URL`, `DISCORD_BOT_TOKEN`, `DISCORD_CLIENT_ID`

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- Discord: discord.js v14
- API: Express 5
- DB: PostgreSQL + Drizzle ORM
- Validation: Zod (`zod/v4`), `drizzle-zod`
- Build: esbuild (CJS bundle)

## Where things live

- Bot commands: `artifacts/api-server/src/bot/commands/`
- Bot entry: `artifacts/api-server/src/bot/index.ts`
- Permission helper: `artifacts/api-server/src/bot/permissions.ts`
- DB schema: `lib/db/src/schema/` — crews, crewMembers, matches, suspensions, transferDemands

## Architecture decisions

- Bot runs alongside Express in the same process — `startBot()` called from `src/index.ts`
- Slash commands are registered globally on every bot startup (Discord caches them, safe to re-register)
- Mod check uses Discord role names: `Founder`, `Senior Mod`, `Mod` — must exist in the server
- Crew ownership tracked in DB (not Discord roles) — owner_discord_id on crews table
- `GuildMembers` privileged intent required for `/add-role` to work (enable in Dev Portal)

## Product

- `/help` `/crews` `/roster` `/demand` — available to everyone
- `/promote` — Crew Owner only
- `/sign-player` `/release-player` `/match-results` — Crew Owner or Captain
- `/league` `/addteam` `/disband-crew` `/set-crew-size` `/add-role` `/strike` `/unstrike` `/suspend` `/bail` — Founder / Co Owner / Commissioner / Community Admin / Head Mod / Senior Mod
- `/setup` — Server Owner only (explains setup steps)

## User preferences

_Populate as you build — explicit user instructions worth remembering across sessions._

## Gotchas

- Discord global slash command registration can take up to 1 hour to propagate to all servers
- For instant propagation during testing, switch to guild-specific registration (pass guild ID to Routes.applicationGuildCommands)
- `GuildMembers` intent must be enabled in the Discord Developer Portal (Privileged Gateway Intents)
- The bot token and client ID must be set as secrets, not env vars

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
