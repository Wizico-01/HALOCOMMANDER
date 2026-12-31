import { useEffect, useState } from "react";
import { supabase } from "./lib/supabase"; // adjust to your existing client export
import { C } from "./ui.jsx";

export default function LicenceManagement({ companyId }) {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [busyId, setBusyId] = useState(null);

  const [capacity, setCapacity] = useState(0);
  const [licences, setLicences] = useState([]);
  const [unassignedCommanders, setUnassignedCommanders] = useState([]);
  const [history, setHistory] = useState([]);
  const [selectedCommanderId, setSelectedCommanderId] = useState("");
  const [tab, setTab] = useState("active"); // 'active' | 'history'

  async function loadAll() {
    if (!companyId) return;
    setLoading(true);
    setError(null);

    try {
      const [subRes, licRes, profRes, histRes] = await Promise.all([
        supabase
          .from("subscriptions")
          .select("licence_quantity")
          .eq("company_id", companyId)
          .order("created_at", { ascending: false })
          .limit(1)
          .maybeSingle(),
        supabase
          .from("commander_licenses")
          .select("id, user_id, status, created_at, revoked_at, revoke_reason")
          .eq("company_id", companyId)
          .order("created_at", { ascending: false }),
        supabase
          .from("user_profiles")
          .select("id, full_name, email, role, status")
          .eq("company_id", companyId)
          .eq("role", "commander"),
        supabase
          .from("licence_assignment_history")
          .select("id, commander_user_id, action, reason, created_at")
          .eq("company_id", companyId)
          .order("created_at", { ascending: false })
          .limit(50),
      ]);

      if (subRes.error) throw subRes.error;
      if (licRes.error) throw licRes.error;
      if (profRes.error) throw profRes.error;
      if (histRes.error) throw histRes.error;

      const profiles = profRes.data || [];
      const profileMap = Object.fromEntries(profiles.map((p) => [p.id, p]));
      const activeLicences = (licRes.data || []).filter((l) => l.status === "active");
      const activeUserIds = new Set(activeLicences.map((l) => l.user_id));

      setCapacity(Number(subRes.data?.licence_quantity ?? 0));
      setLicences(
        activeLicences.map((l) => ({
          ...l,
          profile: profileMap[l.user_id] || null,
        }))
      );
      setUnassignedCommanders(profiles.filter((p) => !activeUserIds.has(p.id)));
      setHistory(
        (histRes.data || []).map((h) => ({
          ...h,
          profile: profileMap[h.commander_user_id] || null,
        }))
      );
    } catch (err) {
      setError(err?.message || "Failed to load commander licences.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadAll();
  }, [companyId]);

  const assigned = licences.length;
  const available = Math.max(0, capacity - assigned);

  async function handleRevoke(licence) {
    const reason = window.prompt(
      "Optional reason for revoking this commander's licence (their historical reports will be preserved):",
      "Commander left organization"
    );
    if (reason === null) return;

    setBusyId(licence.id);
    setError(null);
    const { error: rpcErr } = await supabase.rpc("revoke_commander_licence", {
      p_licence_id: licence.id,
      p_reason: reason.trim() || "Access revoked by organization administrator",
    });
    setBusyId(null);

    if (rpcErr) {
      setError(rpcErr.message);
      return;
    }
    loadAll();
  }

  async function handleAssign() {
    if (!selectedCommanderId) return;
    setBusyId("assign");
    setError(null);

    const { error: rpcErr } = await supabase.rpc("assign_commander_licence", {
      p_commander_user_id: selectedCommanderId,
      p_action: "assigned",
      p_reason: "Assigned via Licence Management dashboard",
    });
    setBusyId(null);

    if (rpcErr) {
      setError(rpcErr.message);
      return;
    }
    setSelectedCommanderId("");
    loadAll();
  }

  if (loading) {
    return <div style={{ padding: 20, color: C.textSub }}>Loading commander licences...</div>;
  }

  return (
    <section style={{ color: C.navy }}>
      {/* Capacity Summary */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))",
          gap: 12,
          marginBottom: 20,
        }}
      >
        {[
          ["Purchased Licences", capacity],
          ["Assigned Licences", assigned],
          ["Available Licences", available],
        ].map(([label, val]) => (
          <div
            key={label}
            style={{
              background: "#fff",
              border: `1.5px solid ${C.border}`,
              borderRadius: 12,
              padding: 16,
            }}
          >
            <div style={{ fontSize: 12, color: C.textSub }}>{label}</div>
            <div style={{ fontFamily: "'Outfit'", fontSize: 26, fontWeight: 800, marginTop: 4 }}>
              {val}
            </div>
          </div>
        ))}
      </div>

      {error && (
        <div style={{ marginBottom: 14, padding: 12, borderRadius: 8, background: "#fef2f2", border: "1px solid #fecaca", color: "#991b1b", fontSize: 13 }}>
          {error}
        </div>
      )}

      {/* Assign Available Seat */}
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          gap: 10,
          alignItems: "center",
          background: C.bg,
          border: `1px solid ${C.border}`,
          borderRadius: 12,
          padding: 14,
          marginBottom: 18,
        }}
      >
        <select
          value={selectedCommanderId}
          onChange={(e) => setSelectedCommanderId(e.target.value)}
          disabled={available === 0 || unassignedCommanders.length === 0}
          style={{
            flex: "1 1 240px",
            padding: "9px 12px",
            borderRadius: 8,
            border: `1px solid ${C.border}`,
            background: "#fff",
            fontSize: 13,
          }}
        >
          <option value="">
            {available === 0
              ? "No available licences — revoke a seat or upgrade"
              : unassignedCommanders.length === 0
              ? "No unassigned commanders available"
              : "Select a commander to assign a licence..."}
          </option>
          {unassignedCommanders.map((c) => (
            <option key={c.id} value={c.id}>
              {c.full_name || c.email || c.id} ({c.status})
            </option>
          ))}
        </select>
        <button
          type="button"
          onClick={handleAssign}
          disabled={!selectedCommanderId || available === 0 || busyId === "assign"}
          style={{
            padding: "9px 16px",
            borderRadius: 8,
            border: "none",
            background: C.navy,
            color: "#fff",
            fontWeight: 700,
            fontSize: 13,
            cursor: "pointer",
            opacity: !selectedCommanderId || available === 0 ? 0.55 : 1,
          }}
        >
          {busyId === "assign" ? "Assigning..." : "Assign Licence"}
        </button>
      </div>

      {/* Tabs */}
      <div style={{ display: "flex", gap: 8, marginBottom: 12 }}>
        {[
          ["active", `Assigned Licences (${assigned})`],
          ["history", `Assignment History (${history.length})`],
        ].map(([k, lbl]) => (
          <button
            key={k}
            type="button"
            onClick={() => setTab(k)}
            style={{
              padding: "8px 14px",
              borderRadius: 8,
              border: "none",
              cursor: "pointer",
              fontWeight: 700,
              fontSize: 13,
              background: tab === k ? C.navy : C.bg,
              color: tab === k ? "#fff" : C.navy,
            }}
          >
            {lbl}
          </button>
        ))}
      </div>

      {tab === "active" ? (
        <div style={{ overflowX: "auto", border: `1.5px solid ${C.border}`, borderRadius: 12, background: "#fff" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
            <thead style={{ background: C.bg, textAlign: "left" }}>
              <tr>
                <th style={{ padding: 12 }}>Commander</th>
                <th style={{ padding: 12 }}>Email</th>
                <th style={{ padding: 12 }}>Assigned Date</th>
                <th style={{ padding: 12 }}>Action</th>
              </tr>
            </thead>
            <tbody>
              {licences.length === 0 ? (
                <tr>
                  <td colSpan={4} style={{ padding: 16, color: C.textSub }}>
                    No licences are currently assigned.
                  </td>
                </tr>
              ) : (
                licences.map((lic) => (
                  <tr key={lic.id} style={{ borderTop: `1px solid ${C.border}` }}>
                    <td style={{ padding: 12, fontWeight: 700 }}>{lic.profile?.full_name || "Commander"}</td>
                    <td style={{ padding: 12 }}>{lic.profile?.email || "—"}</td>
                    <td style={{ padding: 12 }}>{new Date(lic.created_at).toLocaleDateString("en-NG")}</td>
                    <td style={{ padding: 12 }}>
                      <button
                        type="button"
                        onClick={() => handleRevoke(lic)}
                        disabled={busyId === lic.id}
                        style={{
                          padding: "6px 12px",
                          borderRadius: 6,
                          border: "1px solid #fecaca",
                          background: "#fef2f2",
                          color: "#b91c1c",
                          fontWeight: 700,
                          fontSize: 12,
                          cursor: "pointer",
                        }}
                      >
                        {busyId === lic.id ? "Revoking..." : "Revoke & Free Seat"}
                      </button>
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
                <th style={{ padding: 12 }}>Date</th>
                <th style={{ padding: 12 }}>Commander</th>
                <th style={{ padding: 12 }}>Action</th>
                <th style={{ padding: 12 }}>Reason</th>
              </tr>
            </thead>
            <tbody>
              {history.length === 0 ? (
                <tr>
                  <td colSpan={4} style={{ padding: 16, color: C.textSub }}>
                    No licence assignment history recorded yet.
                  </td>
                </tr>
              ) : (
                history.map((h) => (
                  <tr key={h.id} style={{ borderTop: `1px solid ${C.border}` }}>
                    <td style={{ padding: 12 }}>{new Date(h.created_at).toLocaleString("en-NG")}</td>
                    <td style={{ padding: 12, fontWeight: 700 }}>{h.profile?.full_name || h.profile?.email || h.commander_user_id}</td>
                    <td style={{ padding: 12, textTransform: "capitalize" }}>{h.action}</td>
                    <td style={{ padding: 12, color: C.textSub }}>{h.reason || "—"}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}