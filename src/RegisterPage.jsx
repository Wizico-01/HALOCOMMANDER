import { useState } from "react";
import { navigate } from "./lib/nav.js";
import { C, FontStyles } from "./ui.jsx";
import { CONTACT_EMAIL, CORPORATE_ENQUIRY_PATH } from "./HomePage.jsx";

const go = (p) => (e) => {
  e.preventDefault();
  window.scrollTo(0, 0);
  navigate(p);
};

export default function RegisterPage() {
  const initialLicences = (() => {
    try {
      const p = new URLSearchParams(window.location.search).get("licences");
      return p ? String(Math.max(1, parseInt(p, 10) || 1)) : "";
    } catch {
      return "";
    }
  })();

  const [f, setF] = useState({
    company: "",
    name: "",
    email: "",
    phone: "",
    commanders: initialLicences,
  });
  const [err, setErr] = useState("");
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  const submit = (e) => {
    e.preventDefault();
    if (!f.company.trim() || !f.name.trim() || !/^\S+@\S+\.\S+$/.test(f.email)) {
      setErr("Please enter your company, your name and a valid email.");
      return;
    }
    const body = [
      "Onboarding mode: Self-service monthly subscription",
      `Company: ${f.company}`,
      `Contact: ${f.name}`,
      `Email: ${f.email}`,
      `Phone: ${f.phone}`,
      `Monthly commander licences: ${f.commanders || "Not specified"}`,
    ].join("\n");
    window.location.href = `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(
      "RAFEL self-service setup: " + f.company
    )}&body=${encodeURIComponent(body)}`;
  };

  const inp = {
    width: "100%",
    padding: "12px 14px",
    border: `1.5px solid ${C.border}`,
    borderRadius: 10,
    fontSize: 14,
    fontFamily: "inherit",
    marginBottom: 12,
    boxSizing: "border-box",
  };

  return (
    <div style={{ fontFamily: "'DM Sans',sans-serif", color: C.text, background: C.bg, minHeight: "100vh", padding: "32px 16px" }}>
      <FontStyles />
      <div style={{ maxWidth: 480, margin: "0 auto" }}>
        <a href="/" onClick={go("/")} style={{ color: C.textSub, fontSize: 13, textDecoration: "none" }}>
          ← Back to home
        </a>
        <form
          onSubmit={submit}
          style={{
            marginTop: 16,
            background: "#fff",
            border: `1.5px solid ${C.border}`,
            borderRadius: 16,
            padding: 24,
            boxShadow: C.shadow,
          }}
        >
          <div style={{ color: C.goldDark, fontWeight: 700, fontSize: 12, letterSpacing: 2, marginBottom: 8 }}>
            SELF-SERVICE MONTHLY SETUP
          </div>
          <h1 style={{ fontFamily: "'Outfit'", fontSize: 26, fontWeight: 800, margin: "0 0 10px" }}>
            Register your company
          </h1>
          <p style={{ color: C.textSub, fontSize: 14, marginBottom: 18, lineHeight: 1.6 }}>
            Select your monthly commander licence count to prepare your administrator onboarding. Live payment verification is connected separately.
          </p>
          {err && (
            <div role="alert" style={{ color: C.danger, fontSize: 13, marginBottom: 12 }}>
              {err}
            </div>
          )}
          <input style={inp} placeholder="Company name" value={f.company} onChange={set("company")} />
          <input style={inp} placeholder="Your full name" value={f.name} onChange={set("name")} />
          <input style={inp} type="email" placeholder="Work email" value={f.email} onChange={set("email")} />
          <input style={inp} type="tel" placeholder="Phone (optional)" value={f.phone} onChange={set("phone")} />
          <input
            style={inp}
            type="number"
            min="1"
            placeholder="Commander licences needed (monthly)"
            value={f.commanders}
            onChange={set("commanders")}
          />
          <button
            type="submit"
            style={{
              width: "100%",
              border: "none",
              cursor: "pointer",
              borderRadius: 12,
              padding: "13px 22px",
              fontSize: 14,
              fontWeight: 700,
              fontFamily: "inherit",
              background: `linear-gradient(135deg,${C.gold},${C.goldDark})`,
              color: "#fff",
              boxShadow: "0 4px 16px rgba(240,165,0,.32)",
            }}
          >
            Continue to registration request
          </button>
          <p style={{ textAlign: "center", marginTop: 14, fontSize: 13, color: C.textSub }}>
            Need an invoice or bank transfer?{" "}
            <a
              href={CORPORATE_ENQUIRY_PATH}
              onClick={go(CORPORATE_ENQUIRY_PATH)}
              style={{ color: C.goldDark, fontWeight: 700, textDecoration: "none" }}
            >
              Request Corporate Pricing
            </a>
            {" · "}
            <a href="/login" onClick={go("/login")} style={{ color: C.goldDark, fontWeight: 700, textDecoration: "none" }}>
              Sign in
            </a>
          </p>
        </form>
      </div>
    </div>
  );
}