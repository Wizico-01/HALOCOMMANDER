import { serve } from "https://deno.land/std@0.177.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const PRICE_PER_COMMANDER_NGN = 3500;

type BillingCycle = "monthly" | "quarterly" | "annually";

const PACKAGES: Record<
  string,
  { name: string; licences: number; prices: Record<BillingCycle, number> }
> = {
  essential: {
    name: "RAFEL Essential",
    licences: 10,
    prices: { monthly: 96500, quarterly: 275025, annually: 1042200 },
  },
  standard: {
    name: "RAFEL Standard",
    licences: 20,
    prices: { monthly: 131500, quarterly: 374775, annually: 1420200 },
  },
  advanced: {
    name: "RAFEL Advanced",
    licences: 50,
    prices: { monthly: 236500, quarterly: 674025, annually: 2554200 },
  },
  premium: {
    name: "RAFEL Premium",
    licences: 100,
    prices: { monthly: 411500, quarterly: 1172775, annually: 4444200 },
  },
};

const CYCLE_MONTHS: Record<BillingCycle, number> = {
  monthly: 1,
  quarterly: 3,
  annually: 12,
};

function resolvePackage(planCode: string, billingCycle?: string) {
  // Supports both "essential_monthly" and "essential" + billingCycle
  if (PACKAGES[planCode]) {
    const cycle: BillingCycle =
      billingCycle === "quarterly" || billingCycle === "annually" ? billingCycle : "monthly";
    const pkg = PACKAGES[planCode];
    return {
      canonicalCode: `${planCode}_${cycle}`,
      cycle,
      name: pkg.name,
      licences: pkg.licences,
      amountNgn: pkg.prices[cycle],
    };
  }

  const match = /^(essential|standard|advanced|premium)_(monthly|quarterly|annually)$/.exec(planCode);
  if (!match) return null;

  const pkgKey = match[1];
  const cycle = match[2] as BillingCycle;
  const pkg = PACKAGES[pkgKey];
  return {
    canonicalCode: planCode,
    cycle,
    name: pkg.name,
    licences: pkg.licences,
    amountNgn: pkg.prices[cycle],
  };
}

function jsonRes(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    const paystackSecret = Deno.env.get("PAYSTACK_SECRET_KEY");

    if (!supabaseUrl || !serviceRoleKey || !paystackSecret) {
      return jsonRes({ error: "Missing required server environment variables" }, 500);
    }

    const supabase = createClient(supabaseUrl, serviceRoleKey);
    const body = await req.json();
    const { requestId, companyId, planCode, billingCycle, callbackUrl } = body ?? {};

    // Branch A: Existing trial/active company subscribing to a package
    if (companyId && planCode) {
      const pkg = resolvePackage(String(planCode), billingCycle);
      if (!pkg) {
        return jsonRes({ error: "Invalid subscription package" }, 400);
      }

      // Require authenticated caller belonging to this company (or superadmin)
      const authHeader = req.headers.get("Authorization") || "";
      const token = authHeader.replace(/^Bearer\s+/i, "").trim();
      if (!token) {
        return jsonRes({ error: "Unauthorized" }, 401);
      }

      const { data: userRes, error: userErr } = await supabase.auth.getUser(token);
      if (userErr || !userRes?.user) {
        return jsonRes({ error: "Invalid session" }, 401);
      }

      const { data: callerProfile, error: profErr } = await supabase
        .from("user_profiles")
        .select("id, email, role, company_id")
        .eq("id", userRes.user.id)
        .single();

      if (profErr || !callerProfile) {
        return jsonRes({ error: "Profile not found" }, 403);
      }

      const isAllowed =
        callerProfile.role === "superadmin" ||
        (callerProfile.role === "company_admin" && callerProfile.company_id === companyId);

      if (!isAllowed) {
        return jsonRes({ error: "Forbidden for this company" }, 403);
      }

      const reference = `RAFEL-SUB-${Date.now()}-${String(companyId).slice(0, 8).toUpperCase()}`;
      const amountKobo = pkg.amountNgn * 100;

      const { error: checkoutErr } = await supabase.from("subscription_checkouts").insert({
        reference,
        company_id: companyId,
        plan_code: pkg.canonicalCode,
        billing_cycle: pkg.cycle,
        period_months: CYCLE_MONTHS[pkg.cycle],
        licence_quantity: pkg.licences,
        amount_ngn: pkg.amountNgn,
        status: "pending",
      });

      if (checkoutErr) {
        return jsonRes({ error: `Could not create checkout: ${checkoutErr.message}` }, 500);
      }

      const resolvedCallback =
        callbackUrl ||
        `${req.headers.get("origin") || ""}/admin?payment=success&reference=${encodeURIComponent(reference)}`;

      const paystackRes = await fetch("https://api.paystack.co/transaction/initialize", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${paystackSecret}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email: callerProfile.email || userRes.user.email,
          amount: amountKobo,
          reference,
          callback_url: resolvedCallback,
          metadata: {
            flow: "company_subscription",
            company_id: companyId,
            plan_code: pkg.canonicalCode,
            billing_cycle: pkg.cycle,
            period_months: CYCLE_MONTHS[pkg.cycle],
            licence_quantity: pkg.licences,
          },
        }),
      });

      const paystackData = await paystackRes.json();
      if (!paystackRes.ok || !paystackData?.status) {
        await supabase
          .from("subscription_checkouts")
          .update({ status: "failed" })
          .eq("reference", reference);
        return jsonRes(
          { error: paystackData?.message || "Paystack initialization failed" },
          400
        );
      }

      return jsonRes({
        authorization_url: paystackData.data.authorization_url,
        reference,
      });
    }

    // Branch B: Legacy registration_requests checkout
    if (!requestId) {
      return jsonRes({ error: "Missing requestId or companyId + planCode" }, 400);
    }

    const { data: row, error } = await supabase
      .from("registration_requests")
      .select("*")
      .eq("id", requestId)
      .single();

    if (error || !row) {
      return jsonRes({ error: "Registration request not found" }, 404);
    }

    const amountKobo = row.licence_count * PRICE_PER_COMMANDER_NGN * 100;
    const reference = `RAFEL-${Date.now()}-${row.id.slice(0, 8).toUpperCase()}`;

    const paystackRes = await fetch("https://api.paystack.co/transaction/initialize", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${paystackSecret}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        email: row.email,
        amount: amountKobo,
        reference,
        callback_url: callbackUrl || `${req.headers.get("origin")}/register/success`,
        metadata: {
          flow: "registration_request",
          request_id: row.id,
          company_name: row.company_name,
          licence_count: row.licence_count,
        },
      }),
    });

    const paystackData = await paystackRes.json();
    if (!paystackRes.ok || !paystackData?.status) {
      return jsonRes({ error: paystackData?.message || "Paystack initialization failed" }, 400);
    }

    await supabase
      .from("registration_requests")
      .update({ paystack_reference: reference })
      .eq("id", row.id);

    return jsonRes({
      authorization_url: paystackData.data.authorization_url,
      reference,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return jsonRes({ error: message }, 500);
  }
});
