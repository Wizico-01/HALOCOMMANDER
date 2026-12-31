import { useEffect, useMemo, useState } from "react";
import { supabase } from "./lib/supabase"; // adjust to your existing client export
import { C } from "./ui.jsx";

const STATUS_LABELS = {
  trial: { label: "Trial", bg: "#eef4ff", color: "#1d4ed8" },
  active: { label: "Active", bg: "#e6f4ec", color: "#15803d" },
  expiring_soon: { label: "Expiring Soon", bg: "#fff8e1", color: "#92400e" },
  grace_period: { label: "Grace Period", bg: "#fff3e0", color: "#c2410c" },
  expired: { label: "Expired", bg: "#fef2f2", color: "#b91c1c" },
  suspended: { label: "Suspended", bg: "#fef2f2", color: "#991b1b" },
  cancelled: { label: "Cancelled", bg: "#f1f5f9", color: "#475569" },
};

const CYCLE_LABELS = {
  monthly: "Monthly",
  quarterly: "Quarterly (5% off)",
  annually: "Annually (10% off)",
};

const fmtNgn = (amount, currency = "NGN") => {
  if (amount == null || Number.isNaN(Number(amount))) return "—";
  const prefix = currency === "NGN" ? "₦" : `${currency} `;
  return `${prefix}${Number(amount).toLocaleString("en-NG")}`;
};

const fmtDate = (iso) => {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("en-NG", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
};

export default function OrgSubscriptionDashboard({
  companyId,
  onOpenUpgrade,
  onOpenAddLicences,
  onDownloadInvoice,
}) {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [company, setCompany] = useState(null);
  const [subscription, setSubscription] = useState(null);
  const [plan, setPlan] = useState(null);
  const [assignedCount, setAssignedCount] = useState(0);
  const [payments, setPayments] = useState([]);
  const [activeTab, setActiveTab] = useState("overview"); // 'overview' | 'payments' | 'manage'

  useEffect(() => {
    let cancelled = false;

    async function loadSubscriptionData() {
      if (!companyId) {
        setLoading(false);
        return;
      }
      setLoading(true);
      setError(null);

      try {
        const [companyRes, subRes, licencesRes, paymentsRes] = await Promise.all([
          supabase
            .from("companies")
            .select("id, name, code, status")
            .eq("id", companyId)
            .maybeSingle(),
          supabase
            .from("subscriptions")
            .select("*")
            .eq("company_id", companyId)
            .order("created_at", { ascending: false })
            .limit(1)
            .maybeSingle(),
          supabase
            .from("commander_licenses")
            .select("id", { count: "exact", head: true })
            .eq("company_id", companyId)
            .eq("status", "active"),
          supabase
            .from("payments")
            .select("id, reference, invoice_number, purpose, amount, currency, status, paid_at, created_at")
            .eq("company_id", companyId)
            .order("created_at", { ascending: false })
            .limit(25),
        ]);

        if (companyRes.error) throw companyRes.error;
        if (subRes.error) throw subRes.error;
        if (licencesRes.error) throw licencesRes.error;
        if (paymentsRes.error) throw paymentsRes.error;

        let planRow = null;
        const planKey = subRes.data?.plan_code || subRes.data?.plan_id;
        if (planKey) {
          const { data: pData } = await supabase
            .from("subscription_plans")
            .select("*")
            .eq("id", planKey)
            .maybeSingle();
          planRow = pData || null;
        }

        if (cancelled) return;
        setCompany(companyRes.data || null);
        setSubscription(subRes.data || null);
        setPlan(planRow);
        setAssignedCount(licencesRes.count ?? 0);
        setPayments(paymentsRes.data || []);
      } catch (err) {
        if (!cancelled) setError(err?.message || "Failed to load subscription details.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadSubscriptionData();
    return () => {
      cancelled = true;
    };
  }, [companyId]);

  const metrics = useMemo(() => {
    const capacity = Number(subscription?.licence_quantity ?? 0);
    const assigned = Number(assignedCount ?? 0);
    const available = Math.max(0, capacity - assigned);
    const monthlyEquivalent =
      plan && !plan.is_custom
        ? Number(plan.platform_fee_ngn || 61500) + capacity * Number(plan.per_licence_ngn || 3500)
        : Number(subscription?.unit_price ?? 0);

    return { capacity, assigned, available, monthlyEquivalent };
  }, [subscription, assignedCount, plan]);

  if (loading) {
    return (
      <div style={{ padding: 24, border: `1.5px solid ${C.border}`, borderRadius: 16, background: "#fff" }}>
        Loading subscription details...
      </div>
    );
  }

  if (error) {
    return (
      <div style={{ padding: 20, border: "1px solid #fecaca", borderRadius: 12, background: "#fef2f2", color: "#991b1b" }}>
        {error}
      </div>
    );
  }

  const statusKey = subscription?.status || "expired";
  const statusMeta = STATUS_LABELS[statusKey] || { label: statusKey, bg: C.bg, color: C.navy };
  const billingCycle = subscription?.billing_cycle || "monthly";

  return (
    <section style={{ color: C.navy }}>
      {/* Top Overview Card */}
      <div
        style={{
          background: C.navy,
          color: "#fff",
          borderRadius: 18,
          padding: 24,
          border: `1.5px solid ${C.goldBorder}`,
        }}
      >
        <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", gap: 16, alignItems: "flex-start" }}>
          <div>
            <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: 1.8, textTransform: "uppercase", color: C.goldLight }}>
              {company?.name || "Organization"} · Subscription Overview
            </div>
            <h2 style={{ fontFamily: "'Outfit'", fontSize: 28, fontWeight: 800, margin: "6px 0 4px" }}>
              {plan?.name || subscription?.plan_id || "No Active Package"}
            </h2>
            <div style={{ fontSize: 13, color: "rgba(255,255,255,.75)" }}>
              Billing Cycle: <strong style={{ color: "#fff" }}>{CYCLE_LABELS[billingCycle] || billingCycle}</strong> · Next Renewal:{" "}
              <strong style={{ color: "#fff" }}>{fmtDate(subscription?.current_period_end)}</strong>
            </div>
          </div>

          <span
            style={{
              padding: "6px 14px",
              borderRadius: 999,
              fontSize: 12,
              fontWeight: 800,
              background: statusMeta.bg,
              color: statusMeta.color,
            }}
          >
            {statusMeta.label}
          </span>
        </div>

        {/* Live Database Metrics */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))",
            gap: 12,
            marginTop: 22,
          }}
        >
          {[
            ["Monthly Equivalent", fmtNgn(metrics.monthlyEquivalent, subscription?.currency || "NGN")],
            ["Licence Capacity", metrics.capacity],
            ["Assigned Licences", metrics.assigned],
            ["Available Licences", metrics.available],
          ].map(([label, val]) => (
            <div
              key={label}
              style={{
                background: "rgba(255,255,255,.07)",
                border: "1px solid rgba(255,255,255,.14)",
                borderRadius: 12,
                padding: 14,
              }}
            >
              <div style={{ fontSize: 11, color: "rgba(255,255,255,.7)", fontWeight: 600 }}>{label}</div>
              <div style={{ fontFamily: "'Outfit'", fontSize: 22, fontWeight: 800, marginTop: 4 }}>{val}</div>
            </div>
          ))}
        </div>

        {/* Primary Actions */}
        <div style={{ display: "flex", flexWrap: "wrap", gap: 10, marginTop: 22 }}>
          <button
            type="button"
            onClick={() => onOpenUpgrade?.(subscription)}
            style={{
              padding: "10px 16px",
              borderRadius: 10,
              border: "none",
              background: C.gold,
              color: C.navy,
              fontWeight: 800,
              fontSize: 13,
              cursor: "pointer",
            }}
          >
            Upgrade Package
          </button>
          <button
            type="button"
            onClick={() => onOpenAddLicences?.(subscription)}
            style={{
              padding: "10px 16px",
              borderRadius: 10,
              border: "1px solid rgba(255,255,255,.3)",
              background: "rgba(255,255,255,.08)",
              color: "#fff",
              fontWeight: 700,
              fontSize: 13,
              cursor: "pointer",
            }}
          >
            Purchase Additional Licences
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("payments")}
            style={{
              padding: "10px 16px",
              borderRadius: 10,
              border: "1px solid rgba(255,255,255,.3)",
              background: "transparent",
              color: "#fff",
              fontWeight: 700,
              fontSize: 13,
              cursor: "pointer",
            }}
          >
            View Payment History
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("manage")}
            style={{
              padding: "10px 16px",
              borderRadius: 10,
              border: "1px solid rgba(255,255,255,.3)",
              background: "transparent",
              color: "#fff",
              fontWeight: 700,
              fontSize: 13,
              cursor: "pointer",
            }}
          >
            Manage Subscription
          </button>
        </div>
      </div>

      {/* Sub-navigation Tabs */}
      <div style={{ display: "flex", gap: 8, marginTop: 20, borderBottom: `1px solid ${C.border}`, paddingBottom: 10 }}>
        {[
          ["overview", "Plan & Cycle Details"],
          ["payments", `Payment History & Invoices (${payments.length})`],
          ["manage", "Renewal & Continuity"],
        ].map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setActiveTab(key)}
            style={{
              padding: "8px 14px",
              borderRadius: 8,
              border: "none",
              cursor: "pointer",
              fontWeight: 700,
              fontSize: 13,
              background: activeTab === key ? C.navy : C.bg,
              color: activeTab === key ? "#fff" : C.navy,
            }}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Tab Content */}
      {activeTab === "overview" && (
        <div
          style={{
            marginTop: 16,
            border: `1.5px solid ${C.border}`,
            borderRadius: 14,
            background: "#fff",
            padding: 20,
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
            gap: 16,
            fontSize: 14,
          }}
        >
          <div>
            <div style={{ color: C.textSub, fontSize: 12 }}>Current Period Start</div>
            <strong>{fmtDate(subscription?.current_period_start)}</strong>
          </div>
          <div>
            <div style={{ color: C.textSub, fontSize: 12 }}>Next Renewal Date</div>
            <strong>{fmtDate(subscription?.current_period_end)}</strong>
          </div>
          <div>
            <div style={{ color: C.textSub, fontSize: 12 }}>Grace Period Ends</div>
            <strong>{fmtDate(subscription?.grace_period_ends_at)}</strong>
          </div>
          <div>
            <div style={{ color: C.textSub, fontSize: 12 }}>Scheduled Licence Quantity</div>
            <strong>{subscription?.scheduled_licence_quantity ?? metrics.capacity}</strong>
          </div>
        </div>
      )}

      {activeTab === "payments" && (
        <div style={{ marginTop: 16, overflowX: "auto", border: `1.5px solid ${C.border}`, borderRadius: 14, background: "#fff" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
            <thead style={{ background: C.bg, color: C.navy, textAlign: "left" }}>
              <tr>
                <th style={{ padding: 12 }}>Reference</th>
                <th style={{ padding: 12 }}>Invoice</th>
                <th style={{ padding: 12 }}>Purpose</th>
                <th style={{ padding: 12 }}>Amount</th>
                <th style={{ padding: 12 }}>Status</th>
                <th style={{ padding: 12 }}>Date</th>
                <th style={{ padding: 12 }}>Invoice</th>
              </tr>
            </thead>
            <tbody>
              {payments.length === 0 ? (
                <tr>
                  <td colSpan={7} style={{ padding: 16, color: C.textSub }}>
                    No payment records found for this organization.
                  </td>
                </tr>
              ) : (
                payments.map((p) => (
                  <tr key={p.id} style={{ borderTop: `1px solid ${C.border}` }}>
                    <td style={{ padding: 12, fontFamily: "monospace" }}>{p.reference}</td>
                    <td style={{ padding: 12 }}>{p.invoice_number || "—"}</td>
                    <td style={{ padding: 12 }}>{p.purpose || "subscription"}</td>
                    <td style={{ padding: 12, fontWeight: 700 }}>{fmtNgn(p.amount, p.currency || "NGN")}</td>
                    <td style={{ padding: 12 }}>{p.status}</td>
                    <td style={{ padding: 12 }}>{fmtDate(p.paid_at || p.created_at)}</td>
                    <td style={{ padding: 12 }}>
                      <button
                        type="button"
                        onClick={() => onDownloadInvoice?.(p)}
                        style={{
                          padding: "6px 10px",
                          borderRadius: 6,
                          border: `1px solid ${C.border}`,
                          background: "#fff",
                          color: C.navy,
                          fontWeight: 700,
                          fontSize: 12,
                          cursor: "pointer",
                        }}
                      >
                        Download Invoice
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {activeTab === "manage" && (
        <div style={{ marginTop: 16, border: `1.5px solid ${C.border}`, borderRadius: 14, background: "#fff", padding: 20, fontSize: 14 }}>
          <p style={{ margin: 0, color: C.textSub, lineHeight: 1.6 }}>
            Cancel at period end: <strong style={{ color: C.navy }}>{subscription?.cancel_at_period_end ? "Yes" : "No"}</strong>.
            Emergency panic reporting remains protected during grace periods and account suspensions. Contact RAFEL support or sales to modify billing cycles, enterprise terms, or manual extensions.
          </p>
        </div>
      )}
    </section>
  );
}