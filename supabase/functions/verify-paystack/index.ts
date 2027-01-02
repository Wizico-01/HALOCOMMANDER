import { serve } from "https://deno.land/std@0.177.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const PRICE_PER_COMMANDER_NGN = 3500;

type BillingCycle = "monthly" | "quarterly" | "annually";

const CYCLE_DAYS: Record<BillingCycle, number> = {
  monthly: 30,
  quarterly: 90,
  annually: 365,
};

function normalizeBillingCycle(raw: unknown, planCode?: unknown): BillingCycle {
  if (raw === "quarterly" || raw === "annually" || raw === "monthly") {
    return raw;
  }
  const code = String(planCode || "");
  if (code.endsWith("_quarterly")) return "quarterly";
  if (code.endsWith("_annually")) return "annually";
  return "monthly";
}

function jsonRes(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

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
      return jsonRes({ error: "Missing reference" }, 400);
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    const paystackSecret = Deno.env.get("PAYSTACK_SECRET_KEY");

    if (!supabaseUrl || !serviceRoleKey || !paystackSecret) {
      return jsonRes({ error: "Missing required server environment variables" }, 500);
    }

    const supabase = createClient(supabaseUrl, serviceRoleKey);

    // Branch A: Existing company subscription checkout
    const { data: checkout } = await supabase
      .from("subscription_checkouts")
      .select("*")
      .eq("reference", reference)
      .maybeSingle();

    if (checkout) {
      if (checkout.status === "paid") {
        return jsonRes({
          alreadyProcessed: true,
          companyId: checkout.company_id,
          planCode: checkout.plan_code,
          billingCycle: normalizeBillingCycle(checkout.billing_cycle, checkout.plan_code),
          licenceCount: checkout.licence_quantity,
        });
      }

      const verifyRes = await fetch(
        `https://api.paystack.co/transaction/verify/${encodeURIComponent(reference)}`,
        { headers: { Authorization: `Bearer ${paystackSecret}` } }
      );
      const verifyData = await verifyRes.json();

      const expectedKobo = Math.round(Number(checkout.amount_ngn) * 100);
      if (
        !verifyRes.ok ||
        !verifyData?.status ||
        verifyData.data?.status !== "success" ||
        verifyData.data?.currency !== "NGN" ||
        verifyData.data?.amount !== expectedKobo
      ) {
        return jsonRes(
          {
            error: "Payment verification failed or amount mismatch",
            paystackStatus: verifyData?.data?.status ?? null,
          },
          400
        );
      }

      const billingCycle = normalizeBillingCycle(
        checkout.billing_cycle ?? verifyData.data?.metadata?.billing_cycle,
        checkout.plan_code
      );
      const periodDays = CYCLE_DAYS[billingCycle];

      const nowMs = Date.now();
      const nowIso = new Date(nowMs).toISOString();
      const periodEndIso = new Date(nowMs + periodDays * 24 * 60 * 60 * 1000).toISOString();

      // Expire prior trial/active subscriptions for this company
      await supabase
        .from("subscriptions")
        .update({ status: "expired", updated_at: nowIso })
        .eq("company_id", checkout.company_id)
        .in("status", ["trial", "expiring_soon", "active"]);

      // Create new active subscription matching the verified billing cycle
      const { data: sub, error: subErr } = await supabase
        .from("subscriptions")
        .insert({
          company_id: checkout.company_id,
          plan_code: checkout.plan_code,
          billing_cycle: billingCycle,
          licence_quantity: checkout.licence_quantity,
          unit_price: PRICE_PER_COMMANDER_NGN,
          currency: "NGN",
          status: "active",
          reference,
          current_period_start: nowIso,
          current_period_end: periodEndIso,
          cancel_at_period_end: false,
          provider: "paystack",
          created_at: nowIso,
          updated_at: nowIso,
        })
        .select("id")
        .single();

      if (subErr) throw new Error(`subscriptions insert: ${subErr.message}`);

      // Provision paid commander licence rows for this subscription
      const licenceRows = Array.from({ length: checkout.licence_quantity }, () => ({
        company_id: checkout.company_id,
        subscription_id: sub.id,
        status: "available",
        expires_at: periodEndIso,
        is_trial: false,
      }));
      const { error: licErr } = await supabase.from("commander_licenses").insert(licenceRows);
      if (licErr) throw new Error(`commander_licenses insert: ${licErr.message}`);

      // Record verified payment (idempotent on unique reference)
      const { error: payErr } = await supabase.from("payments").upsert(
        {
          company_id: checkout.company_id,
          subscription_id: sub.id,
          provider: "paystack",
          reference,
          purpose: "subscription_renewal",
          licence_quantity: checkout.licence_quantity,
          billing_cycle: billingCycle,
          amount: checkout.amount_ngn,
          currency: "NGN",
          status: "success",
          provider_payload: verifyData.data ?? null,
          created_at: nowIso,
          verified_at: nowIso,
        },
        { onConflict: "reference" }
      );
      if (payErr) throw new Error(`payments upsert: ${payErr.message}`);

      await supabase
        .from("subscription_checkouts")
        .update({ status: "paid", paid_at: nowIso })
        .eq("id", checkout.id);

      return jsonRes({
        companyId: checkout.company_id,
        planCode: checkout.plan_code,
        billingCycle,
        licenceCount: checkout.licence_quantity,
        periodEnd: periodEndIso,
      });
    }

    // Branch B: Legacy registration_requests flow
    const { data: row, error: rowErr } = await supabase
      .from("registration_requests")
      .select("*")
      .eq("paystack_reference", reference)
      .single();

    if (rowErr || !row) {
      return jsonRes({ error: "Registration or checkout record not found" }, 404);
    }

    if (row.status === "paid") {
      return jsonRes({
        alreadyProcessed: true,
        companyName: row.company_name,
        email: row.email,
        licenceCount: row.licence_count,
      });
    }

    const verifyRes = await fetch(
      `https://api.paystack.co/transaction/verify/${encodeURIComponent(reference)}`,
      { headers: { Authorization: `Bearer ${paystackSecret}` } }
    );
    const verifyData = await verifyRes.json();

    const expectedKobo = row.licence_count * PRICE_PER_COMMANDER_NGN * 100;
    if (
      !verifyRes.ok ||
      !verifyData?.status ||
      verifyData.data?.status !== "success" ||
      verifyData.data?.amount !== expectedKobo
    ) {
      return jsonRes(
        {
          error: "Payment verification failed or amount mismatch",
          paystackStatus: verifyData?.data?.status ?? null,
        },
        400
      );
    }

    const slug = makeCompanySlug(row.company_name);
    const { data: company, error: compErr } = await supabase
      .from("companies")
      .insert({ name: row.company_name, slug, licence_limit: row.licence_count })
      .select()
      .single();
    if (compErr) throw new Error(`companies insert: ${compErr.message}`);

    const tempPassword = generateTempPassword();
    const { data: authData, error: authErr } = await supabase.auth.admin.createUser({
      email: row.email,
      password: tempPassword,
      email_confirm: true,
      user_metadata: { full_name: row.contact_name, company_name: row.company_name },
    });
    if (authErr) {
      await supabase.from("companies").delete().eq("id", company.id);
      throw new Error(`auth createUser: ${authErr.message}`);
    }

    const userId = authData.user.id;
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

    const { data: subscription, error: subErr } = await supabase
      .from("subscriptions")
      .insert({
        company_id: company.id,
        billing_cycle: "monthly",
        licence_quantity: row.licence_count,
        unit_price: PRICE_PER_COMMANDER_NGN,
        currency: "NGN",
        status: "active",
        reference,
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

    const { error: payErr } = await supabase.from("payments").upsert(
      {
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
      },
      { onConflict: "reference" }
    );
    if (payErr) {
      await supabase.from("subscriptions").delete().eq("id", subscription.id);
      await supabase.from("user_profiles").delete().eq("id", userId);
      await supabase.auth.admin.deleteUser(userId);
      await supabase.from("companies").delete().eq("id", company.id);
      throw new Error(`payments insert: ${payErr.message}`);
    }

    await supabase
      .from("registration_requests")
      .update({ status: "paid", company_id: company.id, admin_user_id: userId, paid_at: nowIso })
      .eq("id", row.id);

    return jsonRes({
      companyName: row.company_name,
      email: row.email,
      tempPassword,
      licenceCount: row.licence_count,
    });
  } catch (err) {
    const message = getErrorMessage(err);
    console.error("verify-paystack error:", message);
    return jsonRes({ error: message }, 500);
  }
});
