import { useAuth } from "./AuthContext.jsx";
import { Btn, C, Page, BrandHeader } from "../ui.jsx";

const COPY = {
  "no-profile": { title: "Account not linked", body: "You are signed in, but this account is not linked to a company. Contact your company administrator." },
  deactivated: { title: "Account deactivated", body: "This account has been deactivated. Contact your company administrator." },
  error: { title: "Could not load your account", body: "We could not reach the server. Check your connection and try again." },
};

export default function NoAccess({ reason }) {
  const { signOut, refreshProfile } = useAuth();
  const c = COPY[reason] || COPY.error;
  return (
    <Page>
      <BrandHeader />
      <div className="au" style={{ background: C.white, borderRadius: 20, padding: "28px 24px", boxShadow: C.shadowLg, border: `1.5px solid ${C.border}`, textAlign: "center" }}>
        <div style={{ fontFamily: "'Outfit'", fontSize: 18, fontWeight: 800, color: C.navy, marginBottom: 10 }}>{c.title}</div>
        <p style={{ fontSize: 13, color: C.textSub, lineHeight: 1.6, marginBottom: 20, fontFamily: "'DM Sans'" }}>{c.body}</p>
        {reason === "error" && <div style={{ marginBottom: 10 }}><Btn onClick={refreshProfile}>Try Again</Btn></div>}
        <Btn variant="outline" onClick={signOut}>Sign Out</Btn>
      </div>
    </Page>
  );
}
