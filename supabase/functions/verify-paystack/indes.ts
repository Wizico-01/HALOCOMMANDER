import { serve } from "https://deno.land/std@0.177.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const PRICE_PER_COMMANDER_NGN = 3500;

function generateTempPassword() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789!@#$";
  let out = "Rf!";
  for (let i = 0; i < 9; i++) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return out;
}

function makeCompanySlug(name: string) {
  const base =
    name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 40) || "company";
  const suffix = Math.random().toString(36).slice(2, 6);
  return `${base}-${suffix}`;
}

function getErrorMessage(err: unknown): string {
  if (err instanceof Error) return err.message;
  if (err && typeof err === "object" && "message" in err) {
    return String((err as { message: unknown }).message);
  }
  return String(err);
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const { reference } = await req.json();
    if (!reference) {
      return new Response(JSON.stringify({ error: "Missing reference" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    const paystackSecret = Deno.env.get("PAYSTACK_SECRET_KEY");

    if (!supabaseUrl || !serviceRoleKey || !paystackSecret) {
      return new Response(
        JSON.stringify({ error: "Missing required server environment variables" }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const supabase = createClient(supabaseUrl, serviceRoleKey);

    const { data: row, error: rowErr } = await supabase
      .from("registration_requests")
      .select("*")
      .eq("paystack_reference", reference)
      .single();

    if (rowErr || !row) {
      return new Response(JSON.stringify({ error: "Registration record not found" }), {
        status: 404,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (row.status === "paid") {
      return new Response(
        JSON.stringify({
          alreadyProcessed: true,
          companyName: row.company_name,
          email: row.email,
          licenceCount: row.licence_count,
        }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const verifyRes = await fetch(
      `https://api.paystack.co/transaction/verify/${encodeURIComponent(reference)}`,
      {
        headers: { Authorization: `Bearer ${paystackSecret}` },
      }
    );
    const verifyData = await verifyRes.json();

    const expectedKobo = row.licence_count * PRICE_PER_COMMANDER_NGN * 100;
    if (
      !verifyRes.ok ||
      !verifyData.status ||
      verifyData.data?.status !== "success" ||
      verifyData.data?.amount !== expectedKobo
    ) {
      return new Response(
        JSON.stringify({
          error: "Payment verification failed or amount mismatch",
          paystackStatus: verifyData?.data?.status ?? null,
        }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // 1. Create the company
    const slug = makeCompanySlug(row.company_name);
    const { data: company, error: compErr } = await supabase
      .from("companies")
      .insert({
        name: row.company_name,
        slug,
        licence_limit: row.licence_count,
      })
      .select()
      .single();

    if (compErr) throw new Error(`companies insert: ${compErr.message}`);

    // 2. Create company_admin auth user with temporary password
    const tempPassword = generateTempPassword();
    const { data: authData, error: authErr } = await supabase.auth.admin.createUser({
      email: row.email,
      password: tempPassword,
      email_confirm: true,
      user_metadata: {
        full_name: row.contact_name,
        company_name: row.company_name,
      },
    });

    if (authErr) {
      await supabase.from("companies").delete().eq("id", company.id);
      throw new Error(`auth createUser: ${authErr.message}`);
    }

    const userId = authData.user.id;

    // 3. Upsert user_profiles row
    const { error: profErr } = await supabase.from("user_profiles").upsert(
      {
        id: userId,
        email: row.email,
        full_name: row.contact_name,
        role: "company_admin",
        company_id: company.id,
        status: "active",
        must_change_password: true,
      },
      { onConflict: "id" }
    );

    if (profErr) {
      await supabase.auth.admin.deleteUser(userId);
      await supabase.from("companies").delete().eq("id", company.id);
      throw new Error(`user_profiles upsert: ${profErr.message}`);
    }

    const nowIso = new Date().toISOString();
    const periodEndIso = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString();

    // 4. Create active subscription row
    const { data: subscription, error: subErr } = await supabase
      .from("subscriptions")
      .insert({
        company_id: company.id,
        billing_cycle: "monthly",
        licence_quantity: row.licence_count,
        unit_price: PRICE_PER_COMMANDER_NGN,
        currency: "NGN",
        status: "active",
        current_period_start: nowIso,
        current_period_end: periodEndIso,
        cancel_at_period_end: false,
        provider: "paystack",
        created_at: nowIso,
        updated_at: nowIso,
      })
      .select("id")
      .single();

    if (subErr) {
      await supabase.from("user_profiles").delete().eq("id", userId);
      await supabase.auth.admin.deleteUser(userId);
      await supabase.from("companies").delete().eq("id", company.id);
      throw new Error(`subscriptions insert: ${subErr.message}`);
    }

    // 5. Record verified payment
    const { error: payErr } = await supabase.from("payments").insert({
      company_id: company.id,
      subscription_id: subscription.id,
      provider: "paystack",
      reference,
      purpose: "new_subscription",
      licence_quantity: row.licence_count,
      billing_cycle: "monthly",
      amount: row.licence_count * PRICE_PER_COMMANDER_NGN,
      currency: "NGN",
      status: "success",
      provider_payload: verifyData.data ?? null,
      created_at: nowIso,
      verified_at: nowIso,
    });

    if (payErr) {
      await supabase.from("subscriptions").delete().eq("id", subscription.id);
      await supabase.from("user_profiles").delete().eq("id", userId);
      await supabase.auth.admin.deleteUser(userId);
      await supabase.from("companies").delete().eq("id", company.id);
      throw new Error(`payments insert: ${payErr.message}`);
    }

    // 6. Mark registration request as paid
    const { error: updErr } = await supabase
      .from("registration_requests")
      .update({
        status: "paid",
        company_id: company.id,
        admin_user_id: userId,
        paid_at: nowIso,
      })
      .eq("id", row.id);

    if (updErr) throw new Error(`registration_requests update: ${updErr.message}`);

    return new Response(
      JSON.stringify({
        companyName: row.company_name,
        email: row.email,
        tempPassword,
        licenceCount: row.licence_count,
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (err) {
    const message = getErrorMessage(err);
    console.error("verify-paystack error:", message);
    return new Response(JSON.stringify({ error: message }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});