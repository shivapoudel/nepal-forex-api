const TIMEOUT_MS = 30_000;
const USER_AGENT = "nepal-forex-api/1.0";

/** `fetch` with a timeout, an honest User-Agent and an error on non-2xx responses. */
export async function request(url: string, headers: Record<string, string> = {}): Promise<Response> {
  let response: Response;
  try {
    response = await fetch(url, {
      headers: { "User-Agent": USER_AGENT, ...headers },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch (error) {
    // Node reports every network failure as "fetch failed"; the reason, such as ECONNRESET, is in `cause`.
    throw new Error(`${new URL(url).host} could not be reached (${networkReason(error)})`, { cause: error });
  }
  if (!response.ok) throw new Error(`${url} responded with ${response.status} ${response.statusText}`.trim());
  return response;
}

function networkReason(error: unknown): string {
  const cause = error instanceof Error ? error.cause : undefined;
  if (cause instanceof Error) return ("code" in cause && typeof cause.code === "string" && cause.code) || cause.message;
  return error instanceof Error ? error.message : String(error);
}
