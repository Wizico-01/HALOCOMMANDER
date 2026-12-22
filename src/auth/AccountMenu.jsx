import { useAuth } from "./AuthContext.jsx";
import { navigate } from "../lib/nav.js";
import { C } from "../ui.jsx";

const ROLE_LABEL = { company_admin: "Administrator", control_room: "Control Room", commander: "Commander" };

const pill = {
  background: "rgba(255,255,255,0.08)", border: "1px solid rgba(255,255,255,0.15)", borderRadius: 8,
  padding: "6px 12px", color: "rgba(255,255,255,0.85)", fontSize: 11, cursor: "pointer",
  fontFamily: "'DM Sans'", fontWeight: 600,
};

// Rendered inside the Control Room's top bar (passed as the headerExtra prop).
export default function AccountMenu() {
  const { profile, signOut } = useAuth();
  if (!profile) return null;
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
      <div style={{ textAlign: "right", lineHeight: 1.25 }}>
        <div style={{ fontSize: 12, fontWeight: 600, color: C.white, fontFamily: "'DM Sans'" }}>{profile.full_name}</div>
        <div style={{ fontSize: 9, color: "rgba(255,255,255,0.45)", letterSpacing: 1, fontFamily: "'DM Sans'" }}>
          {(profile.companies?.name || "").toUpperCase()} · {ROLE_LABEL[profile.role]?.toUpperCase()}
        </div>
      </div>
      {profile.role === "company_admin" && <button style={pill} onClick={() => navigate("/admin")}>👥 Commanders</button>}
      <button style={pill} onClick={signOut}>Sign Out</button>
    </div>
  );
}
