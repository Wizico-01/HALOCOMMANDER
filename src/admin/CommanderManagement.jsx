import { useCallback, useEffect, useState } from "react";
import { supabase } from "../supabase.js";
import { callFn } from "../lib/fn.js";
import { useAuth } from "../auth/AuthContext.jsx";
import { navigate } from "../lib/nav.js";
import { AlertBox, Btn, C, Card, FontStyles, RafelLogo, Input, Modal } from "../ui.jsx";

const FN = "manage-commanders";
const smallBtn = (color) => ({
  background: "transparent", border: `1px solid ${color}55`, color, borderRadius: 8, padding: "5px 10px",
  fontSize: 11, fontWeight: 700, cursor: "pointer", fontFamily: "'DM Sans'", whiteSpace: "nowrap",
});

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
  const [commanders, setCommanders] = useState([]);
  const [assigned, setAssigned] = useState(0);
  const [sub, setSub] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [notice, setNotice] = useState("");
  const [showCreate, setShowCreate] = useState(false);
  const [confirm, setConfirm] = useState(null);   // { type, commander }
  const [secret, setSecret] = useState(null);     // { title, name, email, password } shown ONCE
  const [busy, setBusy] = useState(false);
  const [modalError, setModalError] = useState("");

  const load = useCallback(async () => {
    const [p, l, s] = await Promise.all([
      supabase.from("user_profiles")
        .select("id, full_name, email, phone, username, status, must_change_password, created_at")
        .eq("role", "commander").order("created_at", { ascending: false }),
      supabase.from("commander_licenses").select("user_id").eq("status", "active"),
      supabase.from("subscriptions").select("licence_quantity, status").maybeSingle(),
    ]);
    const firstError = p.error || l.error || s.error;
    setLoadError(firstError ? "Could not load commanders. Check your connection and refresh." : "");
    setCommanders(p.data || []);
    setAssigned((l.data || []).length);
    setSub(s.data || null);
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  const purchased = sub?.licence_quantity ?? 0;
  const available = Math.max(0, purchased - assigned);
  const canAdd = sub?.status === "active" && available > 0;

  async function run(action, payload, onOk) {
    setBusy(true); setModalError("");
    const { data, error } = await callFn(FN, { action, ...payload });
    setBusy(false);
    if (error) { setModalError(error); return false; }
    await load();
    onOk?.(data);
    return true;
  }

  function submitCreate(e) {
    e.preventDefault();
    const f = new FormData(e.target);
    run("create", { fullName: f.get("fullName"), email: f.get("email"), phone: f.get("phone"), username: f.get("username") }, (d) => {
      setShowCreate(false);
      setSecret({ title: "Commander created", name: d.commander.fullName, email: d.commander.email, password: d.temporaryPassword });
    });
  }

  function doConfirm() {
    const { type, commander } = confirm;
    if (type === "reset") {
      run("reset_password", { targetId: commander.id }, (d) => {
        setConfirm(null);
        setSecret({ title: "Password reset", name: commander.full_name, email: commander.email, password: d.temporaryPassword });
      });
    } else {
      const action = { deactivate: "deactivate", reactivate: "reactivate", revoke: "revoke_sessions" }[type];
      run(action, { targetId: commander.id }, () => {
        setConfirm(null);
        setNotice({ deactivate: "Commander deactivated and licence released.", reactivate: "Commander reactivated.", revoke: "All sessions revoked." }[type]);
      });
    }
  }

  const CONFIRM_TEXT = {
    reset: (c) => `Reset the password for ${c.full_name}? Their current password stops working, all their sessions end, and they must choose a new password at next login.`,
    revoke: (c) => `Sign ${c.full_name} out of every device now?`,
    deactivate: (c) => `Deactivate ${c.full_name}? They lose access immediately and their licence is released for reuse.`,
    reactivate: (c) => `Reactivate ${c.full_name}? This uses one available licence.`,
  };

  return (
    <div style={{ minHeight: "100vh", background: C.bg, fontFamily: "'DM Sans', sans-serif", color: C.text }}>
      <FontStyles />
      <div style={{ background: C.navy, padding: "0 24px", height: 60, display: "flex", alignItems: "center", justifyContent: "space-between", boxShadow: "0 2px 16px rgba(13,27,62,0.25)" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <RafelLogo size={36} />
          <div>
            <div style={{ fontFamily: "'Outfit'", fontSize: 16, fontWeight: 900, color: C.white }}>HALO<span style={{ color: C.gold }}>COMMANDER</span></div>
            <div style={{ fontSize: 9, color: "rgba(255,255,255,0.4)", letterSpacing: 2 }}>{(profile?.companies?.name || "").toUpperCase()} · COMMANDER MANAGEMENT</div>
          </div>
        </div>
        <div style={{ display: "flex", gap: 8 }}>
          <button onClick={() => navigate("/control")} style={{ ...smallBtn("#ffffff"), border: "1px solid rgba(255,255,255,0.25)" }}>← Control Room</button>
          <button onClick={signOut} style={{ ...smallBtn("#ffffff"), border: "1px solid rgba(255,255,255,0.25)" }}>Sign Out</button>
        </div>
      </div>

      <div style={{ maxWidth: 1000, margin: "0 auto", padding: "24px 16px" }}>
        {notice && <AlertBox type="success" onClose={() => setNotice("")}>{notice}</AlertBox>}
        {loadError && <AlertBox type="error">{loadError}</AlertBox>}
        {sub && sub.status !== "active" && (
          <AlertBox type="info">
            Your subscription is <strong>{sub.status.replace("_", " ")}</strong>. New commanders cannot be added until it is active. Existing commanders and the panic button are unaffected by this screen.
          </AlertBox>
        )}

        <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 12, marginBottom: 20 }}>
          <Stat label="PURCHASED LICENCES" value={purchased} />
          <Stat label="ASSIGNED" value={assigned} color={C.goldDark} />
          <Stat label="AVAILABLE" value={available} color={available > 0 ? C.success : C.danger} />
        </div>

        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14, gap: 12, flexWrap: "wrap" }}>
          <div style={{ fontFamily: "'Outfit'", fontSize: 18, fontWeight: 800, color: C.navy }}>Commanders ({commanders.length})</div>
          <div style={{ width: 220 }}>
            <Btn variant="gold" icon="＋" disabled={!canAdd} onClick={() => { setModalError(""); setShowCreate(true); }}>Add Commander</Btn>
          </div>
        </div>
        {!canAdd && sub?.status === "active" && (
          <AlertBox type="info">All {purchased} licences are in use. Deactivate a commander or purchase more licences to add another.</AlertBox>
        )}

        <Card style={{ padding: 0, overflowX: "auto" }}>
          {loading ? (
            <div style={{ padding: 40, textAlign: "center", color: C.textMuted }}>Loading…</div>
          ) : commanders.length === 0 ? (
            <div style={{ padding: 40, textAlign: "center", color: C.textMuted }}>No commanders yet. Add your first commander.</div>
          ) : (
            <table style={{ width: "100%", borderCollapse: "collapse", minWidth: 720 }}>
              <thead>
                <tr style={{ background: C.bg, textAlign: "left" }}>
                  {["NAME", "EMAIL", "PHONE", "STATUS", "ACTIONS"].map((h) => (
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
      </div>

      {showCreate && (
        <Modal title="Add commander" onClose={busy ? undefined : () => setShowCreate(false)}>
          <form onSubmit={submitCreate}>
            {modalError && <AlertBox type="error">{modalError}</AlertBox>}
            <Input label="FULL NAME" name="fullName" required />
            <Input label="EMAIL ADDRESS" name="email" type="email" required hint="This is the commander's login. It must not be registered anywhere else." />
            <Input label="PHONE NUMBER" name="phone" type="tel" />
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
          <p style={{ fontSize: 13, color: C.textSub, lineHeight: 1.6, marginBottom: 18 }}>{CONFIRM_TEXT[confirm.type](confirm.commander)}</p>
          <div style={{ display: "flex", gap: 10 }}>
            <Btn variant="outline" onClick={() => setConfirm(null)} disabled={busy}>Cancel</Btn>
            <Btn variant={confirm.type === "deactivate" ? "danger" : "primary"} onClick={doConfirm} disabled={busy}>{busy ? "Working…" : "Confirm"}</Btn>
          </div>
        </Modal>
      )}

      {secret && (
        <Modal title={secret.title}>
          <AlertBox type="info">This temporary password is shown <strong>only once</strong>. It is not stored anywhere and cannot be viewed again. Give it to {secret.name} securely; they must change it at first login.</AlertBox>
          <div style={{ fontSize: 11, color: C.textMuted, marginBottom: 4 }}>LOGIN EMAIL</div>
          <div style={{ fontSize: 14, fontWeight: 600, marginBottom: 14 }}>{secret.email}</div>
          <div style={{ fontSize: 11, color: C.textMuted, marginBottom: 4 }}>TEMPORARY PASSWORD</div>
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
