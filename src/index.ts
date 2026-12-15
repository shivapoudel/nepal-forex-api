import type { Hono } from "hono";
import { createApp } from "./routes.ts";

/**
 * Vercel's entry point: it uses the file that imports `hono` and is named `src/index.ts`. No other file at the top of
 * `src` may be named `app` or `server`, or Vercel may pick it instead.
 */
const app: Hono = createApp();

export default app;
