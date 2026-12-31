import { useEffect, useState } from "react";
import { supabase } from "./lib/supabase";
import { C } from "./ui.jsx";

const NIGERIA_STATES = [
  "Abia", "Adamawa", "Akwa Ibom", "Anambra", "Bauchi", "Bayelsa", "Benue", "Borno",
  "Cross River", "Delta", "Ebonyi", "Edo", "Ekiti", "Enugu", "FCT - Abuja", "Gombe",
  "Imo", "Jigawa", "Kaduna", "Kano", "Katsina", "Kebbi", "Kogi", "Kwara", "Lagos",
  "Nasarawa", "Niger", "Ogun", "Ondo", "Osun", "Oyo", "Plateau", "Rivers", "Sokoto",
  "Taraba", "Yobe", "Zamfara",
];

export default function ControlRoomManager({ companyId, onCreateControlRoom }) {
  const [rooms, setRooms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [regionState, setRegionState] = useState("Rivers");

  async function loadControlRooms() {
    if (!companyId) return;
    setLoading(true);
    setError(null);
    const { data, error: fetchErr } = await supabase
      .from("user_profiles")
      .select("id, full_name, email, region_state, status, created_at")
      .eq("company_id", companyId)
      .eq("role", "control_room")
      .order("region_state", { ascending: true });

    if (fetchErr) setError(fetchErr.message);
    else setRooms(data || []);
    setLoading(false);
  }

  useEffect(() => {
    loadControlRooms();
  }, [companyId]);

  async function handleCreate(e) {
    e.preventDefault();
    if (!onCreateControlRoom) {
      setError("Connect onCreateControlRoom to your admin user-creation Edge Function.");
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      await onCreateControlRoom({
        company_id: companyId,
        full_name: fullName.trim(),
        email: email.trim().toLowerCase(),
        password,
        role: "control_room",
        region_state: regionState,
      });
      setFullName("");
      setEmail("");
      setPassword("");
      await loadControlRooms();
    } catch (err) {
      setError(err?.message || "Could not create control room account.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section style={{ color: C.navy }}>
      <div style={{ marginBottom: 16 }}>
        <h3 style={{ fontFamily: "'Outfit'", fontSize: 20, margin: "0 0 4px" }}>
          Regional Control Room Accounts
        </h3>
        <p style={{ fontSize: 13, color: C.textSub, margin: 0 }}>
          Create dedicated logins per state or region. Each control room monitors only its assigned area, while you (Admin) have visibility across all regions and assign all commander licences.
        </p>
      </div>

      {error && (
        <div style={{ marginBottom: 14, padding: 10, borderRadius: 8, background: "#fef2f2", border: "1px solid #fecaca", color: "#991b1b", fontSize: 13 }}>
          {error}
        </div>
      )}

      <form
        onSubmit={handleCreate}
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
          gap: 10,
          background: C.bg,
          border: `1px solid ${C.border}`,
          borderRadius: 12,
          padding: 16,
          marginBottom: 20,
        }}
      >
        <input
          type="text"
          required
          placeholder="Desk name (e.g. Lagos Control)"
          value={fullName}
          onChange={(e) => setFullName(e.target.value)}
          style={{ padding: "9px 12px", borderRadius: 8, border: `1px solid ${C.border}`, fontSize: 13 }}
        />
        <input
          type="email"
          required
          placeholder="control-lagos@company.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          style={{ padding: "9px 12px", borderRadius: 8, border: `1px solid ${C.border}`, fontSize: 13 }}
        />
        <input
          type="password"
          required
          minLength={6}
          placeholder="Temporary password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          style={{ padding: "9px 12px", borderRadius: 8, border: `1px solid ${C.border}`, fontSize: 13 }}
        />
        <select
          value={regionState}
          onChange={(e) => setRegionState(e.target.value)}
          style={{ padding: "9px 12px", borderRadius: 8, border: `1px solid ${C.border}`, background: "#fff", fontSize: 13 }}
        >
          {NIGERIA_STATES.map((st) => (
            <option key={st} value={st}>{st}</option>
          ))}
        </select>
        <button
          type="submit"
          disabled={submitting}
          style={{
            padding: "9px 16px",
            borderRadius: 8,
            border: "none",
            background: C.navy,
            color: "#fff",
            fontWeight: 700,
            fontSize: 13,
            cursor: "pointer",
          }}
        >
          {submitting ? "Creating..." : "Create Control Room"}
        </button>
      </form>

      <div style={{ overflowX: "auto", border: `1.5px solid ${C.border}`, borderRadius: 12, background: "#fff" }}>
        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
          <thead style={{ background: C.bg, textAlign: "left" }}>
            <tr>
              <th style={{ padding: 12 }}>Control Room</th>
              <th style={{ padding: 12 }}>State / Region</th>
              <th style={{ padding: 12 }}>Email</th>
              <th style={{ padding: 12 }}>Status</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={4} style={{ padding: 16, color: C.textSub }}>Loading control rooms...</td></tr>
            ) : rooms.length === 0 ? (
              <tr><td colSpan={4} style={{ padding: 16, color: C.textSub }}>No regional control rooms created yet.</td></tr>
            ) : (
              rooms.map((r) => (
                <tr key={r.id} style={{ borderTop: `1px solid ${C.border}` }}>
                  <td style={{ padding: 12, fontWeight: 700 }}>{r.full_name}</td>
                  <td style={{ padding: 12 }}>{r.region_state || "All Regions"}</td>
                  <td style={{ padding: 12 }}>{r.email}</td>
                  <td style={{ padding: 12, textTransform: "capitalize" }}>{r.status}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}