import { useState } from "react";
import { navigate } from "./lib/nav.js";
import { C, FontStyles } from "./ui.jsx";
import { CONTACT_EMAIL, CONTACT_WHATSAPP } from "./HomePage.jsx";

const go = (p) => (e) => {
  e.preventDefault();
  window.scrollTo(0, 0);
  navigate(p);
};

export default function CorporateEnquiryPage() {
  const [f, setF] = useState({
    company: "",
    name: "",
    email: "",
    phone: "",
    commanders: "",
    notes: "",
  });
  const [err, setErr] = useState("");
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  const submit = (e) => {
    e.preventDefault();
    if (!f.company.trim() || !f.name.trim() || !/^\S+@\S+\.\S+$/.test(f.email)) {
      setErr("Please enter your organisation name, contact name and a valid work email.");
      return;
    }
    const body = [
      "Onboarding mode: Corporate procurement (quotation, invoice & bank transfer)",
      `Organisation: ${f.company}`,
      `Contact: ${f.name}`,
      `Email: ${f.email}`,
      `Phone: ${f.phone}`,
      `Estimated monthly commander licences: ${f.commanders || "Not specified"}`,
      `Procurement notes: ${f.notes || "None"}`,
    ].join("\n");
    window.location.href = `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(
      "RAFEL Corporate Pricing Enquiry: " + f.company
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
      <div style={{ maxWidth: 520, margin: "0 auto" }}>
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
            CORPORATE PROCUREMENT
          </div>
          <h1 style={{ fontFamily: "'Outfit'", fontSize: 26, fontWeight: 800, margin: "0 0 10px" }}>
            Request corporate pricing
          </h1>
          <p style={{ color: C.textSub, fontSize: 14, marginBottom: 18, lineHeight: 1.6 }}>
            Receive a service breakdown, quotation and bank transfer invoice instructions. Your administrator account is provisioned after payment verification.
          </p>
          {err && (
            <div role="alert" style={{ color: C.danger, fontSize: 13, marginBottom: 12 }}>
              {err}
            </div>
          )}
          <input style={inp} placeholder="Organisation name" value={f.company} onChange={set("company")} />
          <input style={inp} placeholder="Procurement or operations contact" value={f.name} onChange={set("name")} />
          <input style={inp} type="email" placeholder="Work email" value={f.email} onChange={set("email")} />
          <input style={inp} type="tel" placeholder="Phone number (optional)" value={f.phone} onChange={set("phone")} />
          <input
            style={inp}
            type="number"
            min="1"
            placeholder="Estimated commander licences (monthly)"
            value={f.commanders}
            onChange={set("commanders")}
          />
          <textarea
            style={{ ...inp, minHeight: 92, resize: "vertical" }}
            placeholder="Regions, compliance requirements, or invoicing notes (optional)"
            value={f.notes}
            onChange={set("notes")}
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
            Submit corporate enquiry
          </button>
          <p style={{ textAlign: "center", marginTop: 14, fontSize: 13, color: C.textSub }}>
            Prefer WhatsApp?{" "}
            <a
              style={{ color: C.goldDark, fontWeight: 700, textDecoration: "none" }}
              href={`https://wa.me/${CONTACT_WHATSAPP}`}
            >
              Message sales
            </a>
            {" · "}
            <a href="/register" onClick={go("/register")} style={{ color: C.goldDark, fontWeight: 700, textDecoration: "none" }}>
              Self-service setup
            </a>
          </p>
        </form>
      </div>
    </div>
  );
}