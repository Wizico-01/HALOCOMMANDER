import { serve } from "https://deno.land/std@0.177.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

function jsonRes(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

function generateTempPassword() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789!@#$";
  let out = "Rg!";
  for (let i = 0; i < 9; i++) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return out;
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY");

    if (!supabaseUrl || !serviceRoleKey || !anonKey) {
      return jsonRes({ error: "Missing server environment variables" }, 500);
    }

    // 1. Authenticate caller from Authorization header
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return jsonRes({ error: "Missing Authorization header" }, 401);
    }

    const userClient = createClient(supabaseUrl, anonKey, {
      global: { headers: { Authorization: authHeader } },
    });
    const { data: { user: caller }, error: authErr } = await userClient.auth.getUser();
    if (authErr || !caller) {
      return jsonRes({ error: "Unauthorized" }, 401);
    }

    const admin = createClient(supabaseUrl, serviceRoleKey);

    // 2. Verify caller is a company_admin
    const { data: callerProfile, error: profErr } = await admin
      .from("user_profiles")
      .select("id, company_id, role, status")
      .eq("id", caller.id)
      .single();

    if (profErr || !callerProfile) {
      return jsonRes({ error: "Caller profile not found" }, 403);
    }
    if (callerProfile.role !== "company_admin" || callerProfile.status !== "active") {
      return jsonRes({ error: "Only active company admins can manage regions" }, 403);
    }

    const companyId = callerProfile.company_id;
    const body = await req.json();
    const { action } = body;

    // --- ACTION: create_region ---
    if (action === "create_region") {
      const name = String(body.name || "").trim();
      const code = body.code ? String(body.code).trim().toUpperCase() : null;
      if (!name) return jsonRes({ error: "Region name is required" }, 400);

      const { data: region, error } = await admin
        .from("regions")
        .insert({
          company_id: companyId,
          name,
          code,
          created_by: caller.id,
        })
        .select("*")
        .single();

      if (error) return jsonRes({ error: error.message }, 400);
      return jsonRes({ region });
    }

    // --- ACTION: create_control_account ---
    if (action === "create_control_account") {
      const regionId = String(body.regionId || "").trim();
      const email = String(body.email || "").trim().toLowerCase();
      const fullName = String(body.fullName || "").trim() || "Regional Control Room";
      const password = body.password ? String(body.password) : generateTempPassword();

      if (!regionId || !email) {
        return jsonRes({ error: "regionId and email are required" }, 400);
      }

      // Confirm region belongs to this company
      const { data: region, error: regErr } = await admin
        .from("regions")
        .select("id, name, company_id")
        .eq("id", regionId)
        .eq("company_id", companyId)
        .single();

      if (regErr || !region) {
        return jsonRes({ error: "Region not found for your company" }, 404);
      }

      // Create auth user (free — does NOT touch commander_licenses)
      const { data: created, error: createErr } = await admin.auth.admin.createUser({
        email,
        password,
        email_confirm: true,
        user_metadata: {
          full_name: fullName,
          role: "regional_control",
          region_id: region.id,
        },
      });

      if (createErr || !created?.user) {
        return jsonRes({ error: createErr?.message || "Failed to create account" }, 400);
      }

      const newUserId = created.user.id;
      const { error: upErr } = await admin.from("user_profiles").upsert(
        {
          id: newUserId,
          company_id: companyId,
          region_id: region.id,
          full_name: fullName,
          email,
          role: "regional_control",
          status: "active",
          must_change_password: false,
          created_by: caller.id,
        },
        { onConflict: "id" }
      );

      if (upErr) {
        await admin.auth.admin.deleteUser(newUserId);
        return jsonRes({ error: upErr.message }, 500);
      }

      return jsonRes({
        account: {
          id: newUserId,
          email,
          fullName,
          regionId: region.id,
          regionName: region.name,
        },
        temporaryPassword: password,
      });
    }

    // --- ACTION: reset_control_password ---
    if (action === "reset_control_password") {
      const targetId = String(body.targetId || "").trim();
      const newPassword = body.password ? String(body.password) : generateTempPassword();
      if (!targetId) return jsonRes({ error: "targetId is required" }, 400);

      const { data: target, error: tErr } = await admin
        .from("user_profiles")
        .select("id, company_id, role, email, full_name")
        .eq("id", targetId)
        .eq("company_id", companyId)
        .eq("role", "regional_control")
        .single();

      if (tErr || !target) {
        return jsonRes({ error: "Regional control account not found" }, 404);
      }

      const { error: updErr } = await admin.auth.admin.updateUserById(targetId, {
        password: newPassword,
      });
      if (updErr) return jsonRes({ error: updErr.message }, 400);

      return jsonRes({
        target: { id: target.id, email: target.email, fullName: target.full_name },
        temporaryPassword: newPassword,
      });
    }

    // --- ACTION: deactivate_control_account ---
    if (action === "deactivate_control_account") {
      const targetId = String(body.targetId || "").trim();
      if (!targetId) return jsonRes({ error: "targetId is required" }, 400);

      const { data: target, error: tErr } = await admin
        .from("user_profiles")
        .select("id")
        .eq("id", targetId)
        .eq("company_id", companyId)
        .eq("role", "regional_control")
        .single();

      if (tErr || !target) {
        return jsonRes({ error: "Regional control account not found" }, 404);
      }

      await admin
        .from("user_profiles")
        .update({ status: "deactivated" })
        .eq("id", targetId);

      // Sign out active sessions
      await admin.auth.admin.signOut(targetId);

      return jsonRes({ ok: true, targetId });
    }

    // --- ACTION: list_regions ---
    if (action === "list_regions") {
      const { data: regions, error: rErr } = await admin
        .from("regions")
        .select("id, name, code, created_at")
        .eq("company_id", companyId)
        .order("name", { ascending: true });

      if (rErr) return jsonRes({ error: rErr.message }, 400);

      const { data: profiles } = await admin
        .from("user_profiles")
        .select("id, full_name, email, role, status, region_id")
        .eq("company_id", companyId)
        .in("role", ["regional_control", "commander"]);

      const enriched = (regions || []).map((r) => {
        const regionProfiles = (profiles || []).filter((p) => p.region_id === r.id);
        return {
          ...r,
          controlAccounts: regionProfiles.filter((p) => p.role === "regional_control"),
          commanderCount: regionProfiles.filter((p) => p.role === "commander" && p.status === "active").length,
        };
      });

      return jsonRes({ regions: enriched });
    }

    return jsonRes({ error: `Unknown action: ${action}` }, 400);
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    console.error("manage-regions error:", msg);
    return jsonRes({ error: msg }, 500);
  }
});
