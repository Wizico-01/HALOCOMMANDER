import { useCallback, useEffect, useRef, useState } from "react";
import { supabase } from "../supabase.js";
import { callFn } from "../lib/fn.js";
import { useAuth } from "../auth/AuthContext.jsx";
import { navigate } from "../lib/nav.js";
import { AlertBox, Btn, C, Card, FontStyles, RafelLogo, Input, Modal } from "../ui.jsx";

const FN = "manage-commanders";
const REGIONS_FN = "manage-regions";
const CORPORATE_ENQUIRY_PATH = "/contact-sales";
const PLATFORM_FEE_MONTHLY = 61500;
const MONTHLY_PRICE_PER_COMMANDER = 3500;

const smallBtn = (color) => ({
  background: "transparent", border: `1px solid ${color}55`, color, borderRadius: 8, padding: "5px 10px",
  fontSize: 11, fontWeight: 700, cursor: "pointer", fontFamily: "'DM Sans'", whiteSpace: "nowrap",
});

const BILLING_CYCLES = [
  { id: "monthly", label: "Monthly", discount: "No discount", note: "Billed monthly", months: 1 },
  { id: "quarterly", label: "Quarterly", discount: "5% off", note: "Paid upfront (3 months)", months: 3 },
  { id: "annually", label: "Annually", discount: "10% off", note: "Paid upfront (12 months)", months: 12 },
];

const PACKAGES = [
  {
    id: "essential",
    name: "RAFEL Essential",
    licences: 10,
    licenceLabel: "10 Commander Licences",
    prices: { monthly: 96500, quarterly: 275025, annually: 1042200 },
  },
  {
    id: "standard",
    name: "RAFEL Standard",
    licences: 20,
    licenceLabel: "20 Commander Licences",
    prices: { monthly: 131500, quarterly: 374775, annually: 1420200 },
  },
  {
    id: "advanced",
    name: "RAFEL Advanced",
    licences: 50,
    licenceLabel: "50 Commander Licences",
    prices: { monthly: 236500, quarterly: 674025, annually: 2554200 },
  },
  {
    id: "premium",
    name: "RAFEL Premium",
    licences: 100,
    licenceLabel: "100 Commander Licences",
    prices: { monthly: 411500, quarterly: 1172775, annually: 4444200 },
  },
  {
    id: "custom",
    name: "RAFEL Custom",
    licences: null,
    licenceLabel: "Above 100 Commander Licences",
    isCustom: true,
  },
];

const PACKAGE_FEATURES = [
  { id: "commander_app", label: "Commander reporting application" },
  { id: "control_room", label: "Centralized control room dashboard" },
  { id: "arrival_departure", label: "Arrival and departure reporting" },
  { id: "panic_alerts", label: "Panic button and emergency alerts" },
  { id: "report_filtering", label: "Report filtering and search" },
  { id: "report_history", label: "Operational report history" },
  { id: "multi_control_room", label: "Multiple regional control room accounts" },
  { id: "licence_lifecycle", label: "Commander licence management & deactivation" },
  { id: "audit_logs", label: "Audit logs" },
  { id: "org_admin", label: "Organization administrator dashboard" },
  { id: "subscription_mgmt", label: "Subscription management" },
  { id: "payment_invoices", label: "Payment history and downloadable invoices" },
  { id: "priority_support", label: "Priority customer support" },
  { id: "assisted_onboarding", label: "Assisted onboarding" },
  { id: "training", label: "Commander and control room training" },
];

function StatusPill({ commander }) {
  const off = commander.status === "deactivated";
  const pending = !off && commander.must_change_password;
  const [label, color, bg] = off ? ["DEACTIVATED", C.danger, C.dangerBg] : pending ? ["AWAITING FIRST LOGIN", C.goldDark, C.goldBg] : ["ACTIVE", C.success, C.successBg];
  return <span style={{ fontSize: 9, fontWeight: 700, letterSpacing: 1, padding: "4px 10px", borderRadius: 20, color, background: bg, border: `1px solid ${color}33`, fontFamily: "'DM Sans'", whiteSpace: "nowrap" }}>{label}</span>;
}

function Stat({ label, value, color }) {
  return (
    <Card style={{ padding: "14px 16px", textAlign: "center" }}>
      <div style={{ fontFamily: "'Outfit'", fontSize: 28, fontWeight: 800, color: color || C.navy, lineHeight: 1 }}>{value}</div>
      <div style={{ fontSize: 10, color: C.textSub, marginTop: 6, letterSpacing: 1, fontFamily: "'DM Sans'" }}>{label}</div>
    </Card>
  );
}

export default function CommanderManagement() {
  const { profile, signOut } = useAuth();
  const [viewMode, setViewMode] = useState("commanders"); // "commanders" | "regions" | "packages"
  const [billingCycle, setBillingCycle] = useState("monthly");
  const [commanders, setCommanders] = useState([]);
  const [regions, setRegions] = useState([]);
  const [assigned, setAssigned] = useState(0);
  const [sub, setSub] = useState(null);
  const [subStatusMeta, setSubStatusMeta] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [notice, setNotice] = useState("");
  const [showCreate, setShowCreate] = useState(false);
  const [showCreateRegion, setShowCreateRegion] = useState(false);
  const [confirm, setConfirm] = useState(null);
  const [secret, setSecret] = useState(null);
  const [selectedPkg, setSelectedPkg] = useState(null);
  const [checkingOut, setCheckingOut] = useState(false);
  const [checkoutError, setCheckoutError] = useState("");
  const [busy, setBusy] = useState(false);
  const [modalError, setModalError] = useState("");

  const verifiedRef = useRef(null);
  const companyId = profile?.company_id;
  const activeCycleMeta = BILLING_CYCLES.find((c) => c.id === billingCycle) || BILLING_CYCLES[0];

  const load = useCallback(async () => {
    let subQuery = supabase
      .from("subscriptions")
      .select("id, plan_code, licence_quantity, status, current_period_end")
      .order("created_at", { ascending: false })
      .limit(1);

    if (companyId) {
      subQuery = subQuery.eq("company_id", companyId);
    }

    const [p, l, s, regRes] = await Promise.all([
      supabase.from("user_profiles")
        .select("id, full_name, email, phone, username, region_id, status, must_change_password, created_at")
        .eq("role", "commander").order("created_at", { ascending: false }),
      supabase.from("commander_licenses").select("user_id").eq("status", "active"),
      subQuery.maybeSingle(),
      callFn(REGIONS_FN, { action: "list_regions" }),
    ]);

    let statusMeta = null;
    if (companyId) {
      const { data: rpcStatus } = await supabase.rpc("get_company_subscription_status", {
        p_company_id: companyId,
      });
      statusMeta = rpcStatus || null;
    }

    const firstError = p.error || l.error || s.error;
    setLoadError(firstError ? "Could not load commanders. Check your connection and refresh." : "");
    setCommanders(p.data || []);
    setAssigned((l.data || []).length);
    setRegions(regRes?.data?.regions || []);

    const nextSub = statusMeta ? {
      id: statusMeta.subscription_id || s.data?.id,
      plan_code: statusMeta.plan_code || s.data?.plan_code,
      licence_quantity: statusMeta.licence_quantity ?? s.data?.licence_quantity ?? 0,
      status: statusMeta.status || s.data?.status || "none",
      current_period_end: statusMeta.current_period_end || s.data?.current_period_end || null,
    } : (s.data || null);

    setSub(nextSub);
    setSubStatusMeta(statusMeta);
    setLoading(false);
    return nextSub;
  }, [companyId]);

  useEffect(() => { load(); }, [load]);

  // Verify payment strictly server-side using only the Paystack reference
  useEffect(() => {
    if (!companyId) return;
    const params = new URLSearchParams(window.location.search);
    const ref = params.get("reference");
    if (params.get("payment") !== "success" || !ref) return;
    if (verifiedRef.current === ref) return;
    verifiedRef.current = ref;

    // Strip query params immediately so reloads never re-trigger verification
    window.history.replaceState({}, "", "/admin");

    let cancelled = false;
    (async () => {
      setNotice("Verifying Paystack payment…");
      const { data, error } = await supabase.functions.invoke("verify-paystack", {
        body: { reference: ref },
      });
      if (cancelled) return;

      const latestSub = await load();
      if (cancelled) return;

      const subLooksActive =
        latestSub?.status === "active" &&
        (!latestSub?.current_period_end || new Date(latestSub.current_period_end) > new Date());

      if (error || data?.error) {
        if (subLooksActive) {
          setLoadError("");
          setNotice(
            `Subscription active (${latestSub.plan_code || "plan"} · ${latestSub.licence_quantity || 0} licences). Regional control & commander access are live.`
          );
          setViewMode("commanders");
          return;
        }
        setNotice("");
        setLoadError(data?.error || error?.message || "Payment verification failed.");
        return;
      }

      setLoadError("");
      setNotice(
        `Subscription active (${data.planCode || latestSub?.plan_code || "plan"} · ${data.totalLicenceCount || data.licenceCount || latestSub?.licence_quantity || 0} licences). Regional control & commander access are live.`
      );
      setViewMode("commanders");
    })();

    return () => { cancelled = true; };
  }, [companyId, load]);

  const isExpired = Boolean(
    subStatusMeta?.is_expired ||
    sub?.status === "expired" ||
    (sub?.current_period_end && new Date(sub.current_period_end) <= new Date())
  );
  const purchased = isExpired ? 0 : (sub?.licence_quantity ?? 0);
  const available = Math.max(0, purchased - assigned);
  const hasUsableSub = sub?.status === "active" || sub?.status === "trial";
  const canAdd = !isExpired && hasUsableSub && available > 0;

  const regionNameById = (regionId) => {
    if (!regionId) return "Unassigned";
    const found = regions.find((r) => r.id === regionId);
    return found ? (found.code ? `${found.name} (${found.code})` : found.name) : "—";
  };

  async function run(action, payload, onOk) {
    setBusy(true); setModalError("");
    const { data, error } = await callFn(FN, { action, ...payload });
    setBusy(false);
    if (error) { setModalError(error); return false; }
    await load();
    onOk?.(data);
    return true;
  }

  async function runRegion(action, payload, onOk) {
    setBusy(true); setModalError("");
    const { data, error } = await callFn(REGIONS_FN, { action, ...payload });
    setBusy(false);
    if (error) { setModalError(error); return false; }
    await load();
    onOk?.(data);
    return true;
  }

  function submitCreate(e) {
    e.preventDefault();
    const f = new FormData(e.target);
    run("create", {
      fullName: f.get("fullName"),
      email: f.get("email"),
      phone: f.get("phone"),
      username: f.get("username"),
      regionId: f.get("regionId") || null,
    }, (d) => {
      setShowCreate(false);
      setSecret({ title: "Commander created", name: d.commander.fullName, email: d.commander.email, password: d.temporaryPassword });
    });
  }

  async function submitCreateRegion(e) {
    e.preventDefault();
    const f = new FormData(e.target);
    const name = String(f.get("name") || "").trim();
    const code = String(f.get("code") || "").trim();
    const email = String(f.get("email") || "").trim();
    const fullName = String(f.get("fullName") || "").trim() || `${name} Control Room`;
    const password = String(f.get("password") || "").trim();

    setBusy(true); setModalError("");
    const { data: regData, error: regErr } = await callFn(REGIONS_FN, {
      action: "create_region",
      name,
      code: code || null,
    });
    if (regErr || !regData?.region?.id) {
      setBusy(false);
      setModalError(regErr || "Could not create region.");
      return;
    }

    const { data: accData, error: accErr } = await callFn(REGIONS_FN, {
      action: "create_control_account",
      regionId: regData.region.id,
      email,
      fullName,
      password: password || undefined,
    });
    setBusy(false);

    if (accErr) {
      await load();
      setModalError(`Region created, but control room account failed: ${accErr}`);
      return;
    }

    setShowCreateRegion(false);
    await load();
    setSecret({
      title: `Regional Control Room created (${regData.region.name})`,
      name: accData.account.fullName,
      email: accData.account.email,
      password: accData.temporaryPassword,
    });
  }

  function doConfirm() {
    const { type, commander, account } = confirm;
    if (type === "reset") {
      run("reset_password", { targetId: commander.id }, (d) => {
        setConfirm(null);
        setSecret({ title: "Password reset", name: commander.full_name, email: commander.email, password: d.temporaryPassword });
      });
    } else if (type === "reset_region") {
      runRegion("reset_control_password", { targetId: account.id }, (d) => {
        setConfirm(null);
        setSecret({ title: "Regional Control password reset", name: account.full_name, email: account.email, password: d.temporaryPassword });
      });
    } else if (type === "deactivate_region") {
      runRegion("deactivate_control_account", { targetId: account.id }, () => {
        setConfirm(null);
        setNotice("Regional control room account deactivated and sessions revoked.");
      });
    } else {
      const action = { deactivate: "deactivate", reactivate: "reactivate", revoke: "revoke_sessions" }[type];
      run(action, { targetId: commander.id }, () => {
        setConfirm(null);
        setNotice({ deactivate: "Commander deactivated and licence released.", reactivate: "Commander reactivated.", revoke: "All sessions revoked." }[type]);
      });
    }
  }

  async function startPaystackCheckout() {
    if (!selectedPkg || !companyId) return;
    setCheckingOut(true);
    setCheckoutError("");
    try {
      const callbackUrl = `${window.location.origin}/admin?payment=success`;
      const { data, error } = await supabase.functions.invoke("init-paystack", {
        body: {
          companyId,
          planCode: `${selectedPkg.pkg.id}_${selectedPkg.cycleMeta.id}`,
          billingCycle: selectedPkg.cycleMeta.id,
          amountNgn: selectedPkg.amountNgn,
          licenceCount: selectedPkg.pkg.licences,
          callbackUrl,
        },
      });

      if (error) throw error;
      if (!data?.authorization_url) {
        throw new Error(data?.error || "No Paystack checkout URL returned.");
      }
      window.location.href = data.authorization_url;
    } catch (err) {
      setCheckoutError(err?.message || "Could not start Paystack payment. Please try again.");
      setCheckingOut(false);
    }
  }

  const CONFIRM_TEXT = {
    reset: (c) => `Reset the password for ${c.commander.full_name}? Their current password stops working, all their sessions end, and they must choose a new password at next login.`,
    revoke: (c) => `Sign ${c.commander.full_name} out of every device now?`,
    deactivate: (c) => `Deactivate ${c.commander.full_name}? They lose access immediately and their licence is released for reuse.`,
    reactivate: (c) => `Reactivate ${c.commander.full_name}? This uses one available licence.`,
    reset_region: (c) => `Reset the password for regional control account ${c.account.email}? Their current password stops working immediately.`,
    deactivate_region: (c) => `Deactivate regional control account ${c.account.email}? They will be signed out of all devices immediately.`,
  };

  return (
    <div style={{ minHeight: "100vh", background: C.bg, fontFamily: "'DM Sans', sans-serif", color: C.text }}>
      <FontStyles />
      <div style={{ background: C.navy, padding: "10px 16px", minHeight: 60, display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 10, boxShadow: "0 2px 16px rgba(13,27,62,0.25)" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12, minWidth: 0 }}>
          <RafelLogo size={36} />
          <div style={{ minWidth: 0 }}>
            <div style={{ fontSize: 9, color: "rgba(255,255,255,0.4)", letterSpacing: 2, wordBreak: "break-word" }}>
              {(profile?.companies?.name || "").toUpperCase()} · COMMANDER MANAGEMENT
            </div>
          </div>
        </div>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <button
            onClick={() => setViewMode("commanders")}
            style={{ ...smallBtn(viewMode === "commanders" ? C.goldLight : "#ffffff"), border: `1px solid ${viewMode === "commanders" ? C.goldBorder : "rgba(255,255,255,0.25)"}` }}
          >
            Commanders
          </button>
          <button
            onClick={() => setViewMode("regions")}
            style={{ ...smallBtn(viewMode === "regions" ? C.goldLight : "#ffffff"), border: `1px solid ${viewMode === "regions" ? C.goldBorder : "rgba(255,255,255,0.25)"}` }}
          >
            Regions & Control Rooms
          </button>
          <button
            onClick={() => setViewMode("packages")}
            style={{ ...smallBtn(viewMode === "packages" ? C.goldLight : "#ffffff"), border: `1px solid ${viewMode === "packages" ? C.goldBorder : "rgba(255,255,255,0.25)"}` }}
          >
            Subscription Plans
          </button>
          <button onClick={() => navigate("/control")} style={{ ...smallBtn("#ffffff"), border: "1px solid rgba(255,255,255,0.25)" }}>← Control Room</button>
          <button onClick={signOut} style={{ ...smallBtn("#ffffff"), border: "1px solid rgba(255,255,255,0.25)" }}>Sign Out</button>
        </div>
      </div>

      <div style={{ maxWidth: 1120, margin: "0 auto", padding: "24px 16px" }}>
        {notice && <AlertBox type="success" onClose={() => setNotice("")}>{notice}</AlertBox>}
        {loadError && <AlertBox type="error">{loadError}</AlertBox>}

        {isExpired && (
          <Card style={{ padding: "16px 20px", marginBottom: 18, border: `1.5px solid ${C.danger}`, background: C.dangerBg }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 14, flexWrap: "wrap" }}>
              <div>
                <div style={{ fontSize: 11, fontWeight: 800, letterSpacing: 1.4, color: C.danger, textTransform: "uppercase" }}>
                  Free Trial Expired
                </div>
                <div style={{ fontSize: 14, color: C.navy, marginTop: 4, lineHeight: 1.5 }}>
                  Your 7-day free trial (3 Commander licences) has expired. Subscribe to a package to restore Commander licences, regional control room access, and full admin features.
                </div>
              </div>
              <Btn variant="gold" onClick={() => setViewMode("packages")}>
                View Subscription Plans
              </Btn>
            </div>
          </Card>
        )}

        {!isExpired && sub?.status === "trial" && (
          <AlertBox type="info">
            7-day free trial active ({sub.licence_quantity} Commander licences)
            {sub.current_period_end ? ` · Ends ${new Date(sub.current_period_end).toLocaleDateString("en-NG")}` : ""}.
          </AlertBox>
        )}

        {viewMode === "packages" ? (
          <div>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 14, flexWrap: "wrap", gap: 12 }}>
              <div>
                <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: 2, color: C.goldDark, textTransform: "uppercase", marginBottom: 4 }}>
                  SUBSCRIPTION PACKAGES
                </div>
                <h2 style={{ fontFamily: "'Outfit'", fontSize: 22, fontWeight: 800, color: C.navy, margin: 0 }}>
                  One full platform. Five capacity options.
                </h2>
                <div style={{ fontSize: 13, color: C.textSub, marginTop: 6, lineHeight: 1.6, maxWidth: 720 }}>
                  Every RAFEL subscription includes full platform access, priority customer support, assisted onboarding and all operational reporting capabilities.
                  Formula: ₦{PLATFORM_FEE_MONTHLY.toLocaleString("en-NG")} monthly platform fee + ₦{MONTHLY_PRICE_PER_COMMANDER.toLocaleString("en-NG")} per commander licence.
                </div>
              </div>
              <button onClick={() => setViewMode("commanders")} style={smallBtn(C.navy)}>
                Back to Commanders
              </button>
            </div>

            <div style={{ display: "inline-flex", flexWrap: "wrap", gap: 6, padding: 6, border: `1.5px solid ${C.border}`, background: "#fff", borderRadius: 12, marginBottom: 20 }}>
              {BILLING_CYCLES.map((cycle) => {
                const active = billingCycle === cycle.id;
                return (
                  <button
                    key={cycle.id}
                    type="button"
                    onClick={() => setBillingCycle(cycle.id)}
                    style={{
                      border: "none",
                      background: active ? C.navy : "transparent",
                      color: active ? "#fff" : C.navy,
                      padding: "9px 14px",
                      borderRadius: 8,
                      fontSize: 13,
                      fontWeight: 700,
                      cursor: "pointer",
                      display: "inline-flex",
                      alignItems: "center",
                      gap: 6,
                      fontFamily: "'DM Sans'",
                    }}
                  >
                    <span>{cycle.label}</span>
                    {cycle.id !== "monthly" && (
                      <span style={{ fontSize: 11, fontWeight: 700, color: active ? C.goldLight : C.goldDark }}>
                        {cycle.discount}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(230px, 1fr))", gap: 14, alignItems: "stretch" }}>
              {PACKAGES.map((pkg) => {
                const price = pkg.isCustom ? null : pkg.prices[billingCycle];

                return (
                  <Card key={pkg.id} style={{ padding: 18, display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
                    <div>
                      <div style={{ borderBottom: `1px solid ${C.border}`, paddingBottom: 12, marginBottom: 12 }}>
                        <div style={{ fontFamily: "'Outfit'", fontSize: 17, fontWeight: 800, color: C.navy }}>
                          {pkg.name}
                        </div>
                        <div style={{ fontSize: 12, fontWeight: 700, color: C.goldDark, marginTop: 4 }}>
                          {pkg.licenceLabel}
                        </div>
                        {pkg.isCustom ? (
                          <>
                            <div style={{ fontFamily: "'Outfit'", fontSize: 22, fontWeight: 800, color: C.navy, marginTop: 10 }}>
                              Contact Sales
                            </div>
                            <div style={{ fontSize: 11, color: C.textSub, marginTop: 4 }}>
                              Custom quotation
                            </div>
                          </>
                        ) : (
                          <>
                            <div style={{ fontFamily: "'Outfit'", fontSize: 24, fontWeight: 800, color: C.navy, marginTop: 10 }}>
                              ₦{price.toLocaleString("en-NG")}
                            </div>
                            <div style={{ fontSize: 11, color: C.textSub, marginTop: 4 }}>
                              {activeCycleMeta.label} · {activeCycleMeta.note}
                            </div>
                          </>
                        )}
                      </div>

                      <ul style={{ listStyle: "none", padding: 0, margin: "0 0 18px", display: "flex", flexDirection: "column", gap: 7 }}>
                        {PACKAGE_FEATURES.map((feat) => (
                          <li key={feat.id} style={{ display: "flex", alignItems: "flex-start", gap: 7, fontSize: 12, lineHeight: 1.35, color: C.textSub }}>
                            <span style={{ color: C.success, fontWeight: 800, flexShrink: 0 }} aria-hidden="true">✓</span>
                            <span>{feat.label}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    {pkg.isCustom ? (
                      <Btn variant="outline" onClick={() => navigate(CORPORATE_ENQUIRY_PATH)}>
                        Contact Sales
                      </Btn>
                    ) : (
                      <Btn
                        variant="gold"
                        onClick={() => {
                          setCheckoutError("");
                          setSelectedPkg({ pkg, cycleMeta: activeCycleMeta, amountNgn: price });
                        }}
                      >
                        Select {pkg.name.replace("RAFEL ", "")}
                      </Btn>
                    )}
                  </Card>
                );
              })}
            </div>
          </div>
        ) : viewMode === "regions" ? (
          <>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14, gap: 12, flexWrap: "wrap" }}>
              <div>
                <div style={{ fontFamily: "'Outfit'", fontSize: 18, fontWeight: 800, color: C.navy }}>
                  Regions & Control Rooms ({regions.length})
                </div>
                <div style={{ fontSize: 12, color: C.textSub, marginTop: 2 }}>
                  Unlimited and free — no commander licences are consumed for regional control rooms.
                </div>
              </div>
              <div style={{ width: 260 }}>
                <Btn variant="gold" icon="＋" onClick={() => { setModalError(""); setShowCreateRegion(true); }}>
                  Create Regional Control Room
                </Btn>
              </div>
            </div>

            <Card style={{ padding: 0, overflowX: "auto" }}>
              {loading ? (
                <div style={{ padding: 40, textAlign: "center", color: C.textMuted }}>Loading…</div>
              ) : regions.length === 0 ? (
                <div style={{ padding: 40, textAlign: "center", color: C.textMuted }}>
                  No regions yet. Create your first regional control room to isolate commanders and reports by region.
                </div>
              ) : (
                <table style={{ width: "100%", borderCollapse: "collapse", minWidth: 720 }}>
                  <thead>
                    <tr style={{ background: C.bg, textAlign: "left" }}>
                      {["REGION", "CONTROL ROOM ACCOUNT", "COMMANDERS", "STATUS", "ACTIONS"].map((h) => (
                        <th key={h} style={{ padding: "10px 16px", fontSize: 9, letterSpacing: 1.5, color: C.textMuted, fontWeight: 700 }}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {regions.map((r) => {
                      const primaryAcc = r.controlAccounts?.[0] || null;
                      const active = primaryAcc?.status === "active";
                      return (
                        <tr key={r.id} style={{ borderTop: `1px solid ${C.border}` }}>
                          <td style={{ padding: "12px 16px" }}>
                            <div style={{ fontSize: 13, fontWeight: 700, color: C.navy }}>{r.name}</div>
                            {r.code && (
                              <span style={{ fontSize: 9, fontWeight: 700, letterSpacing: 1, color: C.goldDark }}>{r.code}</span>
                            )}
                          </td>
                          <td style={{ padding: "12px 16px", fontSize: 12, color: C.textSub }}>
                            {primaryAcc ? (
                              <div>
                                <div style={{ fontWeight: 600, color: C.navy }}>{primaryAcc.full_name}</div>
                                <div>{primaryAcc.email}</div>
                              </div>
                            ) : "—"}
                          </td>
                          <td style={{ padding: "12px 16px", fontSize: 13, fontWeight: 700, color: C.navy }}>
                            {r.commanderCount ?? 0}
                          </td>
                          <td style={{ padding: "12px 16px" }}>
                            {primaryAcc ? (
                              <span style={{
                                fontSize: 9, fontWeight: 700, letterSpacing: 1, padding: "4px 10px", borderRadius: 20,
                                color: active ? C.success : C.danger,
                                background: active ? C.successBg : C.dangerBg,
                                border: `1px solid ${(active ? C.success : C.danger)}33`,
                                whiteSpace: "nowrap",
                              }}>
                                {active ? "ACTIVE" : "DEACTIVATED"}
                              </span>
                            ) : (
                              <span style={{ fontSize: 11, color: C.textMuted }}>No account</span>
                            )}
                          </td>
                          <td style={{ padding: "12px 16px" }}>
                            <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                              <button style={smallBtn(C.navy)} onClick={() => navigate(`/control?region=${r.id}`)}>
                                Open Dashboard
                              </button>
                              {primaryAcc && (
                                <>
                                  <button style={smallBtn(C.goldDark)} onClick={() => { setModalError(""); setConfirm({ type: "reset_region", account: primaryAcc }); }}>
                                    Reset password
                                  </button>
                                  {active && (
                                    <button style={smallBtn(C.danger)} onClick={() => { setModalError(""); setConfirm({ type: "deactivate_region", account: primaryAcc }); }}>
                                      Deactivate
                                    </button>
                                  )}
                                </>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              )}
            </Card>
          </>
        ) : (
          <>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 12, marginBottom: 20 }}>
              <Stat label="ACTIVE LICENCES" value={purchased} />
              <Stat label="ASSIGNED" value={assigned} color={C.goldDark} />
              <Stat label="AVAILABLE" value={available} color={available > 0 ? C.success : C.danger} />
            </div>

            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14, gap: 12, flexWrap: "wrap" }}>
              <div style={{ fontFamily: "'Outfit'", fontSize: 18, fontWeight: 800, color: C.navy }}>Commanders ({commanders.length})</div>
              <div style={{ width: 220 }}>
                <Btn variant="gold" icon="＋" disabled={!canAdd} onClick={() => { setModalError(""); setShowCreate(true); }}>Add Commander</Btn>
              </div>
            </div>
            {!canAdd && !isExpired && hasUsableSub && available === 0 && (
              <AlertBox type="info">All {purchased} licences are in use. Deactivate a commander or upgrade your plan to add another.</AlertBox>
            )}
            <Card style={{ padding: 0, overflowX: "auto" }}>
              {loading ? (
                <div style={{ padding: 40, textAlign: "center", color: C.textMuted }}>Loading…</div>
              ) : commanders.length === 0 ? (
                <div style={{ padding: 40, textAlign: "center", color: C.textMuted }}>No commanders yet. Add your first commander.</div>
              ) : (
                <table style={{ width: "100%", borderCollapse: "collapse", minWidth: 780 }}>
                  <thead>
                    <tr style={{ background: C.bg, textAlign: "left" }}>
                      {["NAME", "EMAIL", "PHONE", "REGION", "STATUS", "ACTIONS"].map((h) => (
                        <th key={h} style={{ padding: "10px 16px", fontSize: 9, letterSpacing: 1.5, color: C.textMuted, fontWeight: 700 }}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {commanders.map((c) => (
                      <tr key={c.id} style={{ borderTop: `1px solid ${C.border}` }}>
                        <td style={{ padding: "12px 16px", fontSize: 13, fontWeight: 600 }}>{c.full_name}</td>
                        <td style={{ padding: "12px 16px", fontSize: 12, color: C.textSub }}>{c.email}</td>
                        <td style={{ padding: "12px 16px", fontSize: 12, color: C.textSub }}>{c.phone || "—"}</td>
                        <td style={{ padding: "12px 16px", fontSize: 12, color: C.navy, fontWeight: 600 }}>{regionNameById(c.region_id)}</td>
                        <td style={{ padding: "12px 16px" }}><StatusPill commander={c} /></td>
                        <td style={{ padding: "12px 16px" }}>
                          <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                            {c.status === "active" ? (
                              <>
                                <button style={smallBtn(C.goldDark)} onClick={() => { setModalError(""); setConfirm({ type: "reset", commander: c }); }}>Reset password</button>
                                <button style={smallBtn(C.textSub)} onClick={() => { setModalError(""); setConfirm({ type: "revoke", commander: c }); }}>Revoke sessions</button>
                                <button style={smallBtn(C.danger)} onClick={() => { setModalError(""); setConfirm({ type: "deactivate", commander: c }); }}>Deactivate</button>
                              </>
                            ) : (
                              <button style={smallBtn(C.success)} disabled={!canAdd} onClick={() => { setModalError(""); setConfirm({ type: "reactivate", commander: c }); }}>Reactivate</button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </Card>
          </>
        )}
      </div>

      {/* Package Confirmation Modal */}
      {selectedPkg && (
        <Modal title="Confirm Subscription" onClose={checkingOut ? undefined : () => setSelectedPkg(null)}>
          {checkoutError && <AlertBox type="error">{checkoutError}</AlertBox>}
          <div style={{ background: C.bg, borderRadius: 12, padding: 14, marginBottom: 16, fontSize: 13, lineHeight: 1.9 }}>
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <span style={{ color: C.textSub }}>Package</span>
              <strong>{selectedPkg.pkg.name}</strong>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <span style={{ color: C.textSub }}>Billing Cycle</span>
              <strong>{selectedPkg.cycleMeta.label} ({selectedPkg.cycleMeta.note})</strong>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <span style={{ color: C.textSub }}>Commander Licences</span>
              <strong>{selectedPkg.pkg.licences}</strong>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <span style={{ color: C.textSub }}>Regional Control Access</span>
              <strong>Included</strong>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", borderTop: `1px solid ${C.border}`, marginTop: 8, paddingTop: 8, fontSize: 15 }}>
              <strong>Total Due</strong>
              <strong>₦{selectedPkg.amountNgn.toLocaleString("en-NG")}</strong>
            </div>
          </div>
          <div style={{ display: "flex", gap: 10 }}>
            <Btn variant="outline" onClick={() => setSelectedPkg(null)} disabled={checkingOut}>Cancel</Btn>
            <Btn variant="gold" onClick={startPaystackCheckout} disabled={checkingOut}>
              {checkingOut ? "Opening Paystack…" : "Pay with Paystack"}
            </Btn>
          </div>
        </Modal>
      )}

      {/* Create Regional Control Room Modal */}
      {showCreateRegion && (
        <Modal title="Create Regional Control Room" onClose={busy ? undefined : () => setShowCreateRegion(false)}>
          <form onSubmit={submitCreateRegion}>
            {modalError && <AlertBox type="error">{modalError}</AlertBox>}
            <Input label="REGION NAME" name="name" required placeholder="e.g. Port Harcourt Region" />
            <Input label="REGION CODE (OPTIONAL)" name="code" placeholder="e.g. PHC" autoCapitalize="characters" />
            <Input label="ACCOUNT DISPLAY NAME" name="fullName" placeholder="e.g. PHC Control Room" />
            <Input label="CONTROL ROOM EMAIL" name="email" type="email" required placeholder="e.g. phc-control@company.com" />
            <Input label="PASSWORD (OPTIONAL)" name="password" type="text" hint="Leave blank to auto-generate a secure password shown once after creation." />
            <div style={{ display: "flex", gap: 10, marginTop: 4 }}>
              <Btn variant="outline" onClick={() => setShowCreateRegion(false)} disabled={busy}>Cancel</Btn>
              <Btn type="submit" disabled={busy}>{busy ? "Creating…" : "Create Region & Account"}</Btn>
            </div>
          </form>
        </Modal>
      )}

      {/* Add Commander Modal */}
      {showCreate && (
        <Modal title="Add commander" onClose={busy ? undefined : () => setShowCreate(false)}>
          <form onSubmit={submitCreate}>
            {modalError && <AlertBox type="error">{modalError}</AlertBox>}
            <Input label="FULL NAME" name="fullName" required />
            <Input label="EMAIL ADDRESS" name="email" type="email" required hint="This is the commander's login. It must not be registered anywhere else." />
            <Input label="PHONE NUMBER" name="phone" type="tel" />
            <div style={{ marginBottom: 14 }}>
              <label style={{ display: "block", fontSize: 10, fontWeight: 700, letterSpacing: 1.2, color: C.textMuted, marginBottom: 6 }}>
                REGION / CONTROL ROOM {regions.length > 0 ? "*" : "(OPTIONAL)"}
              </label>
              <select
                name="regionId"
                required={regions.length > 0}
                defaultValue=""
                style={{
                  width: "100%", padding: "11px 12px", borderRadius: 10, border: `1.5px solid ${C.border}`,
                  fontSize: 13, fontFamily: "'DM Sans'", color: C.text, background: "#fff",
                }}
              >
                <option value="">
                  {regions.length > 0 ? "Select a region…" : "No regions created yet"}
                </option>
                {regions.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.name}{r.code ? ` (${r.code})` : ""}
                  </option>
                ))}
              </select>
            </div>
            <Input label="PREVIOUS USERNAME (OPTIONAL)" name="username" autoCapitalize="none"
              hint="Only if this commander used the old app. Restores their task history, e.g. commanderjohn." />
            <div style={{ display: "flex", gap: 10, marginTop: 4 }}>
              <Btn variant="outline" onClick={() => setShowCreate(false)} disabled={busy}>Cancel</Btn>
              <Btn type="submit" disabled={busy}>{busy ? "Creating…" : "Create & Assign Licence"}</Btn>
            </div>
          </form>
        </Modal>
      )}

      {confirm && (
        <Modal title="Please confirm" onClose={busy ? undefined : () => setConfirm(null)}>
          {modalError && <AlertBox type="error">{modalError}</AlertBox>}
          <p style={{ fontSize: 13, color: C.textSub, lineHeight: 1.6, marginBottom: 18 }}>{CONFIRM_TEXT[confirm.type](confirm)}</p>
          <div style={{ display: "flex", gap: 10 }}>
            <Btn variant="outline" onClick={() => setConfirm(null)} disabled={busy}>Cancel</Btn>
            <Btn variant={confirm.type === "deactivate" || confirm.type === "deactivate_region" ? "danger" : "primary"} onClick={doConfirm} disabled={busy}>{busy ? "Working…" : "Confirm"}</Btn>
          </div>
        </Modal>
      )}

      {secret && (
        <Modal title={secret.title}>
          <AlertBox type="info">This password is shown <strong>only once</strong>. Save it securely—you can reset it anytime from the dashboard.</AlertBox>
          <div style={{ fontSize: 11, color: C.textMuted, marginBottom: 4 }}>LOGIN EMAIL</div>
          <div style={{ fontSize: 14, fontWeight: 600, marginBottom: 14 }}>{secret.email}</div>
          <div style={{ fontSize: 11, color: C.textMuted, marginBottom: 4 }}>PASSWORD</div>
          <div data-testid="temp-password" style={{ fontFamily: "monospace", fontSize: 16, fontWeight: 700, background: C.goldBg, border: `1.5px solid ${C.goldBorder}`, borderRadius: 10, padding: "12px 14px", marginBottom: 14, wordBreak: "break-all", userSelect: "all" }}>{secret.password}</div>
          <div style={{ display: "flex", gap: 10 }}>
            <Btn variant="outline" onClick={() => navigator.clipboard?.writeText(secret.password)}>Copy</Btn>
            <Btn onClick={() => setSecret(null)}>I have saved it, close</Btn>
          </div>
        </Modal>
      )}
    </div>
  );
}
