import { useState } from "react";
import { useAuth } from "./AuthContext.jsx";
import { supabase } from "../supabase.js";
import { callFn } from "../lib/fn.js";
import { validateNewPassword } from "../lib/password.js";
import { AlertBox, Btn, C, Page, PwInput, BrandHeader } from "../ui.jsx";

// Shown instead of the app while profile.must_change_password is true.
// The server (RLS) blocks SITREP access until the Edge Function clears the flag, so this screen
// cannot be bypassed by editing the front end.
export default function ChangePasswordScreen() {
  const { profile, signOut, refreshProfile } = useAuth();
  const [pw, setPw] = useState("");
  const [pw2, setPw2] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setErr("");
    const problem = validateNewPassword(pw, profile?.email);
    if (problem) { setErr(problem); return; }
    if (pw !== pw2) { setErr("Passwords do not match."); return; }
    setBusy(true);
    const { error } = await callFn("change-password", { newPassword: pw });
    if (error) { setBusy(false); setErr(error); return; }
    await supabase.auth.refreshSession();
    setBusy(false);
    setDone(true);
  }

  async function handleContinue() {
    setBusy(true);
    await refreshProfile();
    setBusy(false);
  }

  if (done) {
    return (
      <Page>
        <BrandHeader subtitle="ACCOUNT SECURED" />
        <div
          className="au"
          style={{
            background: C.white,
            borderRadius: 20,
            padding: "32px 24px",
            boxShadow: C.shadowLg,
            border: `1.5px solid ${C.border}`,
            textAlign: "center",
          }}
        >
          <div
            style={{
              width: 60,
              height: 60,
              borderRadius: "50%",
              background: C.successBg,
              border: `1.5px solid ${C.success}`,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: 28,
              color: C.success,
              margin: "0 auto 16px",
              fontWeight: 700,
            }}
          >
            ✓
          </div>
          <h2
            style={{
              fontFamily: "'Outfit', sans-serif",
              fontSize: 20,
              fontWeight: 800,
              color: C.navy,
              margin: "0 0 8px",
            }}
          >
            Password Changed Successfully
          </h2>
          <p
            style={{
              fontSize: 13,
              color: C.textSub,
              fontFamily: "'DM Sans', sans-serif",
              lineHeight: 1.6,
              marginBottom: 24,
            }}
          >
            Your account is now secured with your new password. Click below to continue to your dashboard.
          </p>
          <Btn type="button" onClick={handleContinue} disabled={busy}>
            {busy ? "Loading..." : "Continue to Dashboard"}
          </Btn>
        </div>
      </Page>
    );
  }

  return (
    <Page>
      <BrandHeader subtitle="CHOOSE A NEW PASSWORD" />
      <form className="au" onSubmit={submit} style={{ background: C.white, borderRadius: 20, padding: "28px 24px", boxShadow: C.shadowLg, border: `1.5px solid ${C.border}` }}>
        <AlertBox type="info">
          Hello {profile?.full_name?.split(" ")[0] || ""}, for security you must set your own password before continuing.
        </AlertBox>
        {err && <AlertBox type="error" onClose={() => setErr("")}>{err}</AlertBox>}
        <PwInput label="NEW PASSWORD" autoComplete="new-password" value={pw} onChange={(e) => setPw(e.target.value)}
          hint="At least 10 characters, mixing 3 of: lowercase, uppercase, numbers, symbols." />
        <PwInput label="CONFIRM NEW PASSWORD" autoComplete="new-password" value={pw2} onChange={(e) => setPw2(e.target.value)} />
        <div style={{ marginTop: 8 }}>
          <Btn type="submit" disabled={busy}>{busy ? "Saving..." : "Save Password & Continue"}</Btn>
        </div>
        <button type="button" onClick={signOut}
          style={{ display: "block", margin: "16px auto 0", background: "none", border: "none", color: C.textSub, fontSize: 12, cursor: "pointer", fontFamily: "'DM Sans'" }}>
          Sign out
        </button>
      </form>
    </Page>
  );
}