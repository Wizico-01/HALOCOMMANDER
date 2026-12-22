import { corsHeaders } from "./cors.ts";

export class HttpError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

export const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });

// Wraps a handler: CORS preflight, POST-only, uniform error handling.
// Request bodies, passwords and tokens are NEVER logged.
export function handle(fn: (req: Request) => Promise<Response>) {
  return async (req: Request): Promise<Response> => {
    if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
    try {
      if (req.method !== "POST") throw new HttpError(405, "Method not allowed.");
      return await fn(req);
    } catch (e) {
      if (e instanceof HttpError) return json(e.status, { error: e.message });
      console.error("unhandled_error", e instanceof Error ? e.name : typeof e);
      return json(500, { error: "Something went wrong. Please try again." });
    }
  };
}

// Maps a Postgres/PostgREST error from our SQL functions to a safe, user-facing message.
// Only whitelisted messages from our own triggers are passed through; raw DB text never leaks.
export function mapDbError(err: { message?: string; code?: string }): HttpError {
  const m = err.message ?? "";
  if (m.startsWith("Licence limit reached"))
    return new HttpError(409, "No licences available. Deactivate a commander or purchase more licences.");
  if (m.startsWith("Subscription is")) return new HttpError(402, m);
  if (m.startsWith("Company is suspended")) return new HttpError(403, m);
  if (err.code === "42501" || m === "Not authorised") return new HttpError(403, "You do not have permission to do this.");
  if (err.code === "P0002") return new HttpError(404, "Commander not found.");
  if (err.code === "23505") return new HttpError(409, "That username or email is already in use.");
  if (m === "Commander is already active") return new HttpError(409, m);
  console.error("db_error", err.code ?? "no_code");
  return new HttpError(500, "Something went wrong. Please try again.");
}
