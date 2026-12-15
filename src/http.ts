const TIMEOUT_MS = 30_000;
const USER_AGENT = "nepal-forex-api/1.0";

/** `fetch` with a timeout, an honest User-Agent and an error on non-2xx responses. */
export async function request(url: string, headers: Record<string, string> = {}): Promise<Response> {
  const response = await fetch(url, {
    headers: { "User-Agent": USER_AGENT, ...headers },
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!response.ok) throw new Error(`${url} responded with ${response.status} ${response.statusText}`.trim());
  return response;
}
