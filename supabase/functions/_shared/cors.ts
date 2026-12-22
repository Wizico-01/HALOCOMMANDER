// Auth is a Bearer token (no cookies), so permissive CORS is safe here; the token is the boundary.
export const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Cache-Control": "no-store", // responses may contain a one-time temporary password
};
