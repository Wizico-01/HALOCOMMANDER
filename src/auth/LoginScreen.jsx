import { useState } from "react";
import { useAuth } from "./AuthContext.jsx";
import { AlertBox, Btn, C, Input, Page, PwInput, BrandHeader } from "../ui.jsx";

// Sign-in only. There is intentionally NO sign-up: accounts are created by company administrators.
export default function LoginScreen() {
  const { signIn } = useAuth();
  const [email, setEmail] = useState("");
  const [pw, setPw] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setErr("");
    if (!email.trim() || !pw) { setErr("Enter your email and password."); return; }
    setBusy(true);
    const { error } = await signIn(email, pw);
    setBusy(false);
    if (error) setErr(error);
  }

  return (
    <Page>
      <BrandHeader />
      <form className="au" onSubmit={submit} style={{ background: C.white, borderRadius: 20, padding: "28px 24px", boxShadow: C.shadowLg, border: `1.5px solid ${C.border}` }}>
        <div style={{ fontFamily: "'Outfit'", fontSize: 18, fontWeight: 800, color: C.navy, marginBottom: 20 }}>Sign in</div>
        {err && <AlertBox type="error" onClose={() => setErr("")}>{err}</AlertBox>}
        <Input label="EMAIL ADDRESS" type="email" autoComplete="username" value={email}
          onChange={(e) => setEmail(e.target.value)} placeholder="your@email.com" />
        <PwInput label="PASSWORD" autoComplete="current-password" value={pw} onChange={(e) => setPw(e.target.value)} />
        <div style={{ marginTop: 8 }}>
          <Btn type="submit" disabled={busy}>{busy ? "Signing in..." : "Sign In"}</Btn>
        </div>
        <p style={{ textAlign: "center", marginTop: 16, fontSize: 12, color: C.textSub, fontFamily: "'DM Sans'", lineHeight: 1.6 }}>
          Accounts are created by your company administrator.<br />
          Forgot your password? Ask your administrator to reset it.
        </p>
      </form>
      <p style={{ textAlign: "center", marginTop: 20, fontSize: 11, color: C.textMuted, fontFamily: "'DM Sans'" }}>
        Rafel Global · Confidential System
      </p>
    </Page>
  );
}
