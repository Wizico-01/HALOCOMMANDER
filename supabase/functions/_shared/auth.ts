import { createClient, type SupabaseClient } from "npm:@supabase/supabase-js@2";
import { HttpError } from "./http.ts";

export type Role = "company_admin" | "control_room" | "commander";

export interface Caller {
  admin: SupabaseClient; // service-role client: exists ONLY inside Edge Functions
  userId: string;
  companyId: string;
  companyName: string;
  role: Role;
  email: string;
}

export function adminClient(): SupabaseClient {
  const url = Deno.env.get("SUPABASE_URL");
  const key = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY"); // injected by Supabase, never in React
  if (!url || !key) throw new Error("missing_environment");
  return createClient(url, key, { auth: { autoRefreshToken: false, persistSession: false } });
}

// Identity, role and company come from the VERIFIED token + database, never from the request body.
export async function requireCaller(req: Request, allowed: Role[]): Promise<Caller> {
  const header = req.headers.get("Authorization") ?? "";
  const token = header.startsWith("Bearer ") ? header.slice(7).trim() : "";
  if (!token) throw new HttpError(401, "Sign in required.");

  const admin = adminClient();
  const { data, error } = await admin.auth.getUser(token);
  if (error || !data?.user) throw new HttpError(401, "Your session has expired. Please sign in again.");

  const { data: profile } = await admin
    .from("user_profiles")
    .select("company_id, role, status, email, companies(name)")
    .eq("id", data.user.id)
    .maybeSingle();

  if (!profile || profile.status !== "active") throw new HttpError(403, "This account is not active.");
  if (!allowed.includes(profile.role as Role)) throw new HttpError(403, "You do not have permission to do this.");

  const co = Array.isArray(profile.companies) ? profile.companies[0] : profile.companies;
  return {
    admin,
    userId: data.user.id,
    companyId: profile.company_id as string,
    companyName: (co as { name?: string } | null)?.name ?? "Company",
    role: profile.role as Role,
    email: profile.email as string,
  };
}
