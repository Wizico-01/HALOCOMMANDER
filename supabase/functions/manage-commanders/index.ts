// Company-admin operations on commander accounts. Runs with the service role.
// Actions: create | reset_password | revoke_sessions | deactivate | reactivate
import { requireCaller } from "../_shared/auth.ts";
import { handle, HttpError, json, mapDbError } from "../_shared/http.ts";
import { generateTempPassword } from "../_shared/password.ts";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const USERNAME_RE = /^[a-z0-9._-]{3,40}$/;
const PHONE_RE = /^[0-9+()\-\s]{0,30}$/;

function str(v: unknown, field: string, min: number, max: number): string {
  const s = typeof v === "string" ? v.trim() : "";
  if (s.length < min || s.length > max) throw new HttpError(400, `${field} is required (${min}-${max} characters).`);
  return s;
}
const optional = (v: unknown) => (typeof v === "string" && v.trim() ? v.trim() : null);
function uuid(v: unknown, label = "Invalid commander."): string {
  if (typeof v !== "string" || !UUID_RE.test(v)) throw new HttpError(400, label);
  return v;
}

Deno.serve(handle(async (req) => {
  // Company comes from the verified caller, NEVER from the request body.
  const caller = await requireCaller(req, ["company_admin"]);
  const { admin } = caller;
  const body = await req.json().catch(() => { throw new HttpError(400, "Invalid request."); });

  switch (body?.action) {
    case "create": {
      const fullName = str(body.fullName, "Full name", 2, 100);
      const email = str(body.email, "Email", 5, 254).toLowerCase();
      if (!EMAIL_RE.test(email)) throw new HttpError(400, "Enter a valid email address.");
      const phone = optional(body.phone);
      if (phone && !PHONE_RE.test(phone)) throw new HttpError(400, "Enter a valid phone number.");
      const username = optional(body.username)?.toLowerCase() ?? null;
      if (username && !USERNAME_RE.test(username)) throw new HttpError(400, "Previous username may use letters, numbers, . _ - (3-40 characters).");

      const rawRegionId = optional(body.regionId);
      let regionId: string | null = null;
      if (rawRegionId) {
        regionId = uuid(rawRegionId, "Invalid region selected.");
        const { data: region, error: regErr } = await admin
          .from("regions")
          .select("id")
          .eq("id", regionId)
          .eq("company_id", caller.companyId)
          .maybeSingle();
        if (regErr || !region) {
          throw new HttpError(400, "Selected region does not belong to your company.");
        }
      } else {
        const { count: regionCount } = await admin
          .from("regions")
          .select("id", { count: "exact", head: true })
          .eq("company_id", caller.companyId);
        if ((regionCount ?? 0) > 0) {
          throw new HttpError(400, "Please assign this commander to a region.");
        }
      }

      // Fast, friendly pre-check (the database trigger is the real, race-proof enforcer).
      const { data: sub } = await admin.from("subscriptions").select("status, licence_quantity").eq("company_id", caller.companyId).maybeSingle();
      if (!sub) throw new HttpError(402, "Your company has no active subscription.");
      if (sub.status !== "active") throw new HttpError(402, `Subscription is ${String(sub.status).replace("_", " ")}: new commanders cannot be added.`);
      const { count } = await admin.from("commander_licenses").select("id", { count: "exact", head: true }).eq("company_id", caller.companyId).eq("status", "active");
      if ((count ?? 0) >= sub.licence_quantity) throw new HttpError(409, "No licences available. Deactivate a commander or purchase more licences.");

      const temporaryPassword = generateTempPassword(caller.companyName);
      const { data: created, error: createErr } = await admin.auth.admin.createUser({
        email,
        password: temporaryPassword,
        email_confirm: true,
        user_metadata: { full_name: fullName, region_id: regionId },
      });
      if (createErr || !created?.user) {
        const dup = createErr?.code === "email_exists" || /already|registered/i.test(createErr?.message ?? "");
        if (dup) throw new HttpError(409, "This email is already registered on the platform.");
        console.error("create_user_failed", createErr?.code ?? "unknown");
        throw new HttpError(500, "Could not create the account. Please try again.");
      }

      let { error: rpcErr } = await admin.rpc("provision_commander", {
        p_company: caller.companyId,
        p_actor: caller.userId,
        p_user: created.user.id,
        p_full_name: fullName,
        p_email: email,
        p_phone: phone,
        p_username: username,
        p_region_id: regionId,
      });

      // Fallback if the DB function hasn't been updated to accept p_region_id yet.
      if (rpcErr && /p_region_id|function.*provision_commander/i.test(rpcErr.message ?? "")) {
        const fallback = await admin.rpc("provision_commander", {
          p_company: caller.companyId,
          p_actor: caller.userId,
          p_user: created.user.id,
          p_full_name: fullName,
          p_email: email,
          p_phone: phone,
          p_username: username,
        });
        rpcErr = fallback.error;
        if (!rpcErr && regionId) {
          const { error: regUpdErr } = await admin
            .from("user_profiles")
            .update({ region_id: regionId })
            .eq("id", created.user.id)
            .eq("company_id", caller.companyId);
          if (regUpdErr) rpcErr = regUpdErr;
        }
      }

      if (rpcErr) {
        // Roll back the Auth user so a failed licence/profile step never leaves an orphan login.
        const { error: delErr } = await admin.auth.admin.deleteUser(created.user.id);
        if (delErr) console.error("orphan_auth_user_needs_cleanup", created.user.id);
        throw mapDbError(rpcErr);
      }

      return json(201, { commander: { id: created.user.id, fullName, email, regionId }, temporaryPassword });
    }

    case "reset_password": {
      const targetId = uuid(body.targetId);
      // 1) DB first: forces change at next login, kills sessions, audits (and verifies same-company admin).
      const { error: rpcErr } = await admin.rpc("begin_password_reset", { p_actor: caller.userId, p_target: targetId });
      if (rpcErr) throw mapDbError(rpcErr);
      // 2) Then set the new temporary password. If this step fails the commander is merely forced to change their old one.
      const temporaryPassword = generateTempPassword(caller.companyName);
      const { error: pwErr } = await admin.auth.admin.updateUserById(targetId, { password: temporaryPassword });
      if (pwErr) { console.error("reset_password_failed", pwErr.code ?? "unknown"); throw new HttpError(500, "Could not reset the password. Please try again."); }
      return json(200, { temporaryPassword });
    }

    case "revoke_sessions": {
      const { error } = await admin.rpc("revoke_commander_sessions", { p_actor: caller.userId, p_target: uuid(body.targetId) });
      if (error) throw mapDbError(error);
      return json(200, { ok: true });
    }

    case "deactivate": {
      const targetId = uuid(body.targetId);
      const { error } = await admin.rpc("deactivate_commander", { p_actor: caller.userId, p_target: targetId });
      if (error) throw mapDbError(error);
      // Also block sign-in at the Auth layer (RLS already denies all data immediately).
      const { error: banErr } = await admin.auth.admin.updateUserById(targetId, { ban_duration: "876000h" });
      if (banErr) console.error("ban_failed", banErr.code ?? "unknown");
      return json(200, { ok: true });
    }

    case "reactivate": {
      const targetId = uuid(body.targetId);
      const { error } = await admin.rpc("reactivate_commander", { p_actor: caller.userId, p_target: targetId });
      if (error) throw mapDbError(error);
      const { error: unbanErr } = await admin.auth.admin.updateUserById(targetId, { ban_duration: "none" });
      if (unbanErr) console.error("unban_failed", unbanErr.code ?? "unknown");
      return json(200, { ok: true });
    }

    default:
      throw new HttpError(400, "Unknown action.");
  }
}));
