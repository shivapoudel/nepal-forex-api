import { serve } from "@hono/node-server";
import app from "./index.ts";

const port = Number(process.env.PORT) || 3000;

serve({ fetch: app.fetch, port }, (info) => {
  console.log(`Nepal Forex API on http://localhost:${info.port}`);
});
