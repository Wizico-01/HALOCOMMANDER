// Lets a signed-in user set their own password. This is the ONLY code path that clears
// must_change_password, and it does so only after Supabase Auth accepted the new password.
import { requireCaller } from "../_shared/auth.ts";
import { handle, HttpError, json, mapDbError } from "../_shared/http.ts";
import { validateNewPassword } from "../_shared/password.ts";
import { corsHeaders } from "../_shared/cors.ts";

Deno.serve(handle(async (req) => {
  const caller = await requireCaller(req, ["company_admin", "control_room", "commander"]);
  const body = await req.json().catch(() => { throw new HttpError(400, "Invalid request."); });

  const problem = validateNewPassword(body?.newPassword, caller.email);
  if (problem) throw new HttpError(422, problem);

  const { error: pwErr } = await caller.admin.auth.admin.updateUserById(caller.userId, { password: body.newPassword });
  if (pwErr) {
    const m = (pwErr.message ?? "").toLowerCase();
    if (m.includes("different") || m.includes("same")) throw new HttpError(422, "Choose a password different from your current one.");
    if (pwErr.code === "weak_password" || m.includes("weak")) throw new HttpError(422, "That password is too weak. Try a longer one.");
    console.error("change_password_failed", pwErr.code ?? "unknown");
    throw new HttpError(500, "Could not change the password. Please try again.");
  }

  const { error } = await caller.admin.rpc("mark_password_changed", { p_user: caller.userId });
  if (error) throw mapDbError(error);
  return json(200, { ok: true });
}));
