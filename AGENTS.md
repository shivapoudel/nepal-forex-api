# AGENTS.md

A [Hono](https://hono.dev) API deployed to Vercel, serving exchange rates read live from Nepali banks. The Hono app is
`src/index.ts` (default export); Vercel runs it as the function. Routes are in `src/routes.ts` and each bank's reader is
in `src/banks/`.

## Run

Use pnpm. Node 24 or later runs the TypeScript sources directly.

- `pnpm install`
- `pnpm test` runs the tests and `pnpm typecheck` checks types. Run both after a change.
- `pnpm dev` starts the local server. It is for humans; do not start it to check your work.

## Hono CLI

Run `pnpm exec hono --help` first, and use the CLI instead of a dev server, e.g. `pnpm exec hono request /v1/banks src/index.ts`.
Requests read the banks live.

## Docs

Fetch https://hono.dev/llms.txt to find the page, then fetch it with the `Accept: text/markdown` header, for example `curl -H "Accept: text/markdown" https://hono.dev/docs/guides/best-practices`.
