import { useEffect, useState } from "react";
import { supabase } from "../supabase.js"; // adjust to your existing client export
import { C } from "../ui.jsx";

export default function SuperadminDashboard() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [tab, setTab] = useState("trials"); // 'trials' | 'orgs'
  const [busyId, setBusyId] = useState(null);

  const [trials, setTrials] = useState([]);
  const [orgs, setOrgs] = useState([]);
  const [paymentsTotal, setPaymentsTotal] = useState(0);

  async function loadAll() {
    setLoading(true);
    setError(null);

    try {
      const [trialsRes, companiesRes, subsRes, paymentsRes] = await Promise.all([
        supabase
          .from("trial_applications")
          .select("*")
          .order("created_at", { ascending: false })
          .limit(50),
        supabase
          .from("companies")
          .select("id, name, code, status, created_at")
          .order("created_at", { ascending: false }),
        supabase
          .from("subscriptions")
          .select("*")
          .order("created_at", { ascending: false }),
        supabase
          .from("payments")
          .select("amount, status")
          .in("status", ["success", "paid", "completed"]),
      ]);

      if (trialsRes.error) throw trialsRes.error;
      if (companiesRes.error) throw companiesRes.error;
      if (subsRes.error) throw subsRes.error;
      if (paymentsRes.error) throw paymentsRes.error;

      const subByCompany = {};
      for (const s of subsRes.data || []) {
        if (!subByCompany[s.company_id]) subByCompany[s.company_id] = s;
      }

      setTrials(trialsRes.data || []);
      setOrgs(
        (companiesRes.data || []).map((c) => ({
          ...c,
          subscription: subByCompany[c.id] || null,
        }))
      );
      setPaymentsTotal(
        (paymentsRes.data || []).reduce((sum, p) => sum + Number(p.amount || 0), 0)
      );
    } catch (err) {
      setError(err?.message || "Failed to load superadmin data. Confirm your role is 'superadmin'.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadAll();
  }, []);

  async function handleReviewTrial(appId, decision) {
    setBusyId(appId);
    setError(null);
    const { error: rpcErr } = await supabase.rpc("review_trial_application", {
      p_application_id: appId,
      p_decision: decision,
    });
    setBusyId(null);
    if (rpcErr) {
      setError(rpcErr.message);
      return;
    }
    loadAll();
  }

  async function handleExtendOrSuspend(sub, newStatus, extendDays = 0) {
    const reason = window.prompt(
      `Enter reason for setting status to "${newStatus}"${extendDays ? ` (+${extendDays} days)` : ""}:`,
      extendDays ? `Granted ${extendDays}-day manual extension` : `Status updated to ${newStatus}`
    );
    if (reason === null) return;

    setBusyId(sub.id);
    setError(null);
    const { error: rpcErr } = await supabase.rpc("superadmin_update_subscription", {
      p_subscription_id: sub.id,
      p_new_status: newStatus,
      p_extend_days: extendDays,
      p_reason: reason.trim() || "Manual superadmin adjustment",
    });
    setBusyId(null);
    if (rpcErr) {
      setError(rpcErr.message);
      return;
    }
    loadAll();
  }

  const pendingTrials = trials.filter((t) => t.status === "pending").length;
  const activeOrgs = orgs.filter((o) =>
    ["active", "trial", "expiring_soon"].includes(o.subscription?.status)
  ).length;

  if (loading) {
    return <div style={{ padding: 24, color: C.textSub }}>Loading RAFEL Superadmin dashboard...</div>;
  }

  return (
    <section style={{ color: C.navy }}>
      {/* Header */}
      <div
        style={{
          background: C.navy,
          color: "#fff",
          borderRadius: 18,
          padding: 24,
          border: `1.5px solid ${C.goldBorder}`,
        }}
      >
        <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: 1.8, color: C.goldLight, textTransform: "uppercase" }}>
          RAFEL Global · Platform Oversight
        </div>
        <h2 style={{ fontFamily: "'Outfit'", fontSize: 28, fontWeight: 800, margin: "6px 0 18px" }}>
          Superadmin Control Center
        </h2>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))", gap: 12 }}>
          {[
            ["Total Organizations", orgs.length],
            ["Active / Trial Orgs", activeOrgs],
            ["Pending Trial Requests", pendingTrials],
            ["Verified Revenue", `₦${paymentsTotal.toLocaleString("en-NG")}`],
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
              <div style={{ fontSize: 11, color: "rgba(255,255,255,.7)" }}>{label}</div>
              <div style={{ fontFamily: "'Outfit'", fontSize: 22, fontWeight: 800, marginTop: 4 }}>{val}</div>
            </div>
          ))}
        </div>
      </div>

      {error && (
        <div style={{ marginTop: 16, padding: 12, borderRadius: 8, background: "#fef2f2", border: "1px solid #fecaca", color: "#991b1b", fontSize: 13 }}>
          {error}
        </div>
      )}

      {/* Tabs */}
      <div style={{ display: "flex", gap: 8, marginTop: 20, marginBottom: 14 }}>
        <button
          type="button"
          onClick={() => setTab("trials")}
          style={{
            padding: "9px 16px",
            borderRadius: 8,
            border: "none",
            fontWeight: 700,
            fontSize: 13,
            cursor: "pointer",
            background: tab === "trials" ? C.navy : C.bg,
            color: tab === "trials" ? "#fff" : C.navy,
          }}
        >
          Trial Applications ({trials.length})
        </button>
        <button
          type="button"
          onClick={() => setTab("orgs")}
          style={{
            padding: "9px 16px",
            borderRadius: 8,
            border: "none",
            fontWeight: 700,
            fontSize: 13,
            cursor: "pointer",
            background: tab === "orgs" ? C.navy : C.bg,
            color: tab === "orgs" ? "#fff" : C.navy,
          }}
        >
          Organizations ({orgs.length})
        </button>
      </div>

      {tab === "trials" ? (
        <div style={{ overflowX: "auto", border: `1.5px solid ${C.border}`, borderRadius: 12, background: "#fff" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
            <thead style={{ background: C.bg, textAlign: "left" }}>
              <tr>
                <th style={{ padding: 12 }}>Organization</th>
                <th style={{ padding: 12 }}>Contact</th>
                <th style={{ padding: 12 }}>Licences</th>
                <th style={{ padding: 12 }}>Status</th>
                <th style={{ padding: 12 }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {trials.length === 0 ? (
                <tr>
                  <td colSpan={5} style={{ padding: 16, color: C.textSub }}>
                    No trial applications submitted yet.
                  </td>
                </tr>
              ) : (
                trials.map((t) => (
                  <tr key={t.id} style={{ borderTop: `1px solid ${C.border}` }}>
                    <td style={{ padding: 12 }}>
                      <div style={{ fontWeight: 700 }}>{t.organization_name}</div>
                      <div style={{ fontSize: 11, color: C.textSub }}>{t.organization_type}</div>
                    </td>
                    <td style={{ padding: 12 }}>
                      <div>{t.contact_name}</div>
                      <div style={{ fontSize: 11, color: C.textSub }}>{t.official_email}</div>
                    </td>
                    <td style={{ padding: 12 }}>{t.expected_commander_licences}</td>
                    <td style={{ padding: 12, textTransform: "capitalize", fontWeight: 700 }}>{t.status}</td>
                    <td style={{ padding: 12 }}>
                      {t.status === "pending" ? (
                        <div style={{ display: "flex", gap: 6 }}>
                          <button
                            type="button"
                            disabled={busyId === t.id}
                            onClick={() => handleReviewTrial(t.id, "approved")}
                            style={{ padding: "5px 10px", borderRadius: 6, border: "none", background: "#15803d", color: "#fff", fontSize: 12, fontWeight: 700, cursor: "pointer" }}
                          >
                            Approve (7d)
                          </button>
                          <button
                            type="button"
                            disabled={busyId === t.id}
                            onClick={() => handleReviewTrial(t.id, "rejected")}
                            style={{ padding: "5px 10px", borderRadius: 6, border: "1px solid #fecaca", background: "#fef2f2", color: "#b91c1c", fontSize: 12, fontWeight: 700, cursor: "pointer" }}
                          >
                            Reject
                          </button>
                        </div>
                      ) : (
                        <span style={{ fontSize: 12, color: C.textSub }}>Reviewed</span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      ) : (
        <div style={{ overflowX: "auto", border: `1.5px solid ${C.border}`, borderRadius: 12, background: "#fff" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
            <thead style={{ background: C.bg, textAlign: "left" }}>
              <tr>
                <th style={{ padding: 12 }}>Organization</th>
                <th style={{ padding: 12 }}>Plan</th>
                <th style={{ padding: 12 }}>Licences</th>
                <th style={{ padding: 12 }}>Status</th>
                <th style={{ padding: 12 }}>Period End</th>
                <th style={{ padding: 12 }}>Controls</th>
              </tr>
            </thead>
            <tbody>
              {orgs.map((o) => {
                const sub = o.subscription;
                return (
                  <tr key={o.id} style={{ borderTop: `1px solid ${C.border}` }}>
                    <td style={{ padding: 12 }}>
                      <div style={{ fontWeight: 700 }}>{o.name}</div>
                      <div style={{ fontSize: 11, color: C.textSub }}>{o.code || o.id}</div>
                    </td>
                    <td style={{ padding: 12 }}>{sub?.plan_code || sub?.plan_id || "—"}</td>
                    <td style={{ padding: 12 }}>{sub?.licence_quantity ?? 0}</td>
                    <td style={{ padding: 12, textTransform: "capitalize", fontWeight: 700 }}>{sub?.status || "none"}</td>
                    <td style={{ padding: 12 }}>
                      {sub?.current_period_end
                        ? new Date(sub.current_period_end).toLocaleDateString("en-NG")
                        : "—"}
                    </td>
                    <td style={{ padding: 12 }}>
                      {sub ? (
                        <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                          <button
                            type="button"
                            disabled={busyId === sub.id}
                            onClick={() => handleExtendOrSuspend(sub, "active", 7)}
                            style={{ padding: "5px 9px", borderRadius: 6, border: `1px solid ${C.border}`, background: "#fff", color: C.navy, fontSize: 11, fontWeight: 700, cursor: "pointer" }}
                          >
                            +7 Days
                          </button>
                          <button
                            type="button"
                            disabled={busyId === sub.id}
                            onClick={() => handleExtendOrSuspend(sub, "suspended", 0)}
                            style={{ padding: "5px 9px", borderRadius: 6, border: "1px solid #fecaca", background: "#fef2f2", color: "#b91c1c", fontSize: 11, fontWeight: 700, cursor: "pointer" }}
                          >
                            Suspend
                          </button>
                        </div>
                      ) : (
                        <span style={{ fontSize: 12, color: C.textSub }}>No sub</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}