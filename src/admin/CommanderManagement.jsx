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

// Monthly packages shown inside Admin Dashboard (NO "Request Free Trial" button)
const MONTHLY_PACKAGES = [
  {
    code: "starter_monthly",
    name: "Starter Monthly",
    licences: 5,
    amountNgn: 25000,
    perks: ["5 Commander licences", "Live SitRep & panic alerts", "Core admin management"],
  },
  {
    code: "regional_monthly",
    name: "Regional Monthly",
    licences: 15,
    amountNgn: 65000,
    perks: ["15 Commander licences", "Regional control room access", "Priority dispatch & audit logs"],
  },
  {
    code: "command_monthly",
    name: "Command Monthly",
    licences: 30,
    amountNgn: 120000,
    perks: ["30 Commander licences", "Multi-region control room accounts", "Full fleet & SLA oversight"],
  },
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
  const [viewMode, setViewMode] = useState("commanders"); // "commanders" | "packages"
  const [commanders, setCommanders] = useState([]);
  const [assigned, setAssigned] = useState(0);
  const [sub, setSub] = useState(null);
  const [subStatusMeta, setSubStatusMeta] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [notice, setNotice] = useState("");
  const [showCreate, setShowCreate] = useState(false);
  const [confirm, setConfirm] = useState(null);   // { type, commander }
  const [secret, setSecret] = useState(null);     // { title, name, email, password } shown ONCE
  const [selectedPkg, setSelectedPkg] = useState(null); // package confirmation modal
  const [checkingOut, setCheckingOut] = useState(false);
  const [checkoutError, setCheckoutError] = useState("");
  const [busy, setBusy] = useState(false);
  const [modalError, setModalError] = useState("");

  const companyId = profile?.company_id;

  const load = useCallback(async () => {
    const [p, l, s] = await Promise.all([
      supabase.from("user_profiles")
        .select("id, full_name, email, phone, username, status, must_change_password, created_at")
        .eq("role", "commander").order("created_at", { ascending: false }),
      supabase.from("commander_licenses").select("user_id").eq("status", "active"),
      supabase.from("subscriptions").select("id, plan_code, licence_quantity, status, current_period_end").order("created_at", { ascending: false }).limit(1).maybeSingle(),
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
    setSub(statusMeta ? {
      id: statusMeta.subscription_id || s.data?.id,
      plan_code: statusMeta.plan_code || s.data?.plan_code,
      licence_quantity: statusMeta.licence_quantity ?? s.data?.licence_quantity ?? 0,
      status: statusMeta.status || s.data?.status || "none",
      current_period_end: statusMeta.current_period_end || s.data?.current_period_end || null,
    } : (s.data || null));
    setSubStatusMeta(statusMeta);
    setLoading(false);
  }, [companyId]);

  useEffect(() => { load(); }, [load]);

  // Verify payment strictly server-side using only the Paystack reference
  useEffect(() => {
    if (!companyId) return;
    const params = new URLSearchParams(window.location.search);
    const ref = params.get("reference");
    if (params.get("payment") !== "success" || !ref) return;

    (async () => {
      setNotice("Verifying Paystack payment…");
      const { data, error } = await supabase.functions.invoke("verify-paystack", {
        body: { reference: ref },
      });
      window.history.replaceState({}, "", "/admin");

      if (error || data?.error) {
        setNotice("");
        setLoadError(data?.error || error?.message || "Payment verification failed.");
        return;
      }

      setNotice(
        `Subscription active (${data.planCode || "monthly"} · ${data.licenceCount || 0} licences). Regional control & commander access are live.`
      );
      setViewMode("commanders");
      await load();
    })();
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

  async function startPaystackCheckout() {
    if (!selectedPkg || !companyId) return;
    setCheckingOut(true);
    setCheckoutError("");
    try {
      const callbackUrl = `${window.location.origin}/admin?payment=success`;
      const { data, error } = await supabase.functions.invoke("init-paystack", {
        body: {
          companyId,
          planCode: selectedPkg.code,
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
    reset: (c) => `Reset the password for ${c.full_name}? Their current password stops working, all their sessions end, and they must choose a new password at next login.`,
    revoke: (c) => `Sign ${c.full_name} out of every device now?`,
    deactivate: (c) => `Deactivate ${c.full_name}? They lose access immediately and their licence is released for reuse.`,
    reactivate: (c) => `Reactivate ${c.full_name}? This uses one available licence.`,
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
          <button onClick={() => setViewMode(viewMode === "packages" ? "commanders" : "packages")} style={{ ...smallBtn(C.goldLight), border: `1px solid ${C.goldBorder}` }}>
            {viewMode === "packages" ? "← Commanders" : "Monthly Plans"}
          </button>
          <button onClick={() => navigate("/control")} style={{ ...smallBtn("#ffffff"), border: "1px solid rgba(255,255,255,0.25)" }}>← Control Room</button>
          <button onClick={signOut} style={{ ...smallBtn("#ffffff"), border: "1px solid rgba(255,255,255,0.25)" }}>Sign Out</button>
        </div>
      </div>

      <div style={{ maxWidth: 1000, margin: "0 auto", padding: "24px 16px" }}>
        {notice && <AlertBox type="success" onClose={() => setNotice("")}>{notice}</AlertBox>}
        {loadError && <AlertBox type="error">{loadError}</AlertBox>}

        {/* Trial Expiration / Subscription Notification Banner */}
        {isExpired && (
          <Card style={{ padding: "16px 20px", marginBottom: 18, border: `1.5px solid ${C.danger}`, background: C.dangerBg }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 14, flexWrap: "wrap" }}>
              <div>
                <div style={{ fontSize: 11, fontWeight: 800, letterSpacing: 1.4, color: C.danger, textTransform: "uppercase" }}>
                  Free Trial Expired
                </div>
                <div style={{ fontSize: 14, color: C.navy, marginTop: 4, lineHeight: 1.5 }}>
                  Your 7-day free trial (3 Commander licences) has expired. Subscribe to a 1-month package to restore Commander licences, regional control room access, and full admin features.
                </div>
              </div>
              <Btn variant="gold" onClick={() => setViewMode("packages")}>
                Subscribe (Monthly)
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
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14, flexWrap: "wrap", gap: 10 }}>
              <div>
                <h2 style={{ fontFamily: "'Outfit'", fontSize: 22, fontWeight: 800, color: C.navy, margin: 0 }}>
                  Monthly Subscription Packages
                </h2>
                <div style={{ fontSize: 13, color: C.textSub, marginTop: 4 }}>
                  Select a 1-month plan to confirm and pay via Paystack. Unlocks Commander licences and regional control room access.
                </div>
              </div>
              <button onClick={() => setViewMode("commanders")} style={smallBtn(C.navy)}>
                Back to Commanders
              </button>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: 14 }}>
              {MONTHLY_PACKAGES.map((pkg) => (
                <Card key={pkg.code} style={{ padding: 20, display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
                  <div>
                    <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: 1.4, color: C.goldDark, textTransform: "uppercase" }}>
                      1-Month Plan
                    </div>
                    <div style={{ fontFamily: "'Outfit'", fontSize: 20, fontWeight: 800, color: C.navy, marginTop: 4 }}>
                      {pkg.name}
                    </div>
                    <div style={{ fontFamily: "'Outfit'", fontSize: 26, fontWeight: 800, color: C.navy, margin: "10px 0 14px" }}>
                      ₦{pkg.amountNgn.toLocaleString("en-NG")} <span style={{ fontSize: 12, fontWeight: 500, color: C.textSub }}>/ month</span>
                    </div>
                    <ul style={{ margin: "0 0 18px", paddingLeft: 18, fontSize: 13, color: C.textSub, lineHeight: 1.7 }}>
                      {pkg.perks.map((perk) => <li key={perk}>{perk}</li>)}
                    </ul>
                  </div>
                  <Btn
                    variant="gold"
                    onClick={() => {
                      setCheckoutError("");
                      setSelectedPkg(pkg);
                    }}
                  >
                    Select {pkg.name}
                  </Btn>
                </Card>
              ))}
            </div>
          </div>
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
              <AlertBox type="info">All {purchased} licences are in use. Deactivate a commander or upgrade your monthly plan to add another.</AlertBox>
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
          </>
        )}
      </div>

      {/* Package Confirmation -> Paystack Modal */}
      {selectedPkg && (
        <Modal title="Confirm Monthly Subscription" onClose={checkingOut ? undefined : () => setSelectedPkg(null)}>
          {checkoutError && <AlertBox type="error">{checkoutError}</AlertBox>}
          <div style={{ background: C.bg, borderRadius: 12, padding: 14, marginBottom: 16, fontSize: 13, lineHeight: 1.9 }}>
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <span style={{ color: C.textSub }}>Package</span>
              <strong>{selectedPkg.name}</strong>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <span style={{ color: C.textSub }}>Commander Licences</span>
              <strong>{selectedPkg.licences} (1 Month)</strong>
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
