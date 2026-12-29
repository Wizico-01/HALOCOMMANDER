import { useState } from "react";
import { navigate } from "./lib/nav.js";
import { supabase } from "./supabase.js"; // adjust path if yours is named differently
import { C, FontStyles } from "./ui.jsx";
import {
  MONTHLY_PRICE_PER_COMMANDER,
  CURRENCY_SYMBOL,
  CORPORATE_ENQUIRY_PATH,
} from "./HomePage.jsx";

const go = (p) => (e) => {
  e.preventDefault();
  window.scrollTo(0, 0);
  navigate(p);
};

export default function RegisterPage() {
  const initialLicences = (() => {
    try {
      const p = new URLSearchParams(window.location.search).get("licences");
      return p ? String(Math.max(1, parseInt(p, 10) || 1)) : "1";
    } catch {
      return "1";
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
  const [saving, setSaving] = useState(false);
  const [checkingOut, setCheckingOut] = useState(false);
  const [savedRequest, setSavedRequest] = useState(null);

  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const unitPrice = MONTHLY_PRICE_PER_COMMANDER || 3500;
  const licenceCount = Math.max(1, parseInt(f.commanders, 10) || 1);
  const monthlyTotal = licenceCount * unitPrice;

  const submitForm = async (e) => {
    e.preventDefault();
    setErr("");

    if (!f.company.trim() || !f.name.trim() || !/^\S+@\S+\.\S+$/.test(f.email)) {
      setErr("Please enter your company name, full name and a valid work email.");
      return;
    }

    setSaving(true);
    try {
      const { data, error } = await supabase
        .from("registration_requests")
        .insert({
          company_name: f.company.trim(),
          contact_name: f.name.trim(),
          email: f.email.trim().toLowerCase(),
          phone: f.phone.trim() || null,
          licence_count: licenceCount,
          monthly_amount: monthlyTotal,
          status: "pending_payment",
        })
        .select()
        .single();

      if (error) throw error;
      setSavedRequest(data);
    } catch (error) {
      setErr(error.message || "Could not save your request. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  const handleCheckout = async () => {
    setErr("");
    setCheckingOut(true);
    try {
      const { data, error } = await supabase.functions.invoke("init-paystack", {
        body: {
          requestId: savedRequest.id,
          callbackUrl: `${window.location.origin}/register/success`,
        },
      });

      if (error) throw error;
      if (!data?.authorization_url) throw new Error(data?.error || "No checkout link returned.");

      window.location.href = data.authorization_url;
    } catch (error) {
      setErr(error.message || "Could not start checkout. Please try again.");
      setCheckingOut(false);
    }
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

  const btnGold = {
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
  };

  return (
    <div style={{ fontFamily: "'DM Sans',sans-serif", color: C.text, background: C.bg, minHeight: "100vh", padding: "32px 16px" }}>
      <FontStyles />
      <div style={{ maxWidth: 480, margin: "0 auto" }}>
        <a href="/" onClick={go("/")} style={{ color: C.textSub, fontSize: 13, textDecoration: "none" }}>
          ← Back to home
        </a>

        {!savedRequest ? (
          <form
            onSubmit={submitForm}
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
              Enter your details and monthly commander licence count to review your order summary.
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

            <div style={{ background: C.bg, borderRadius: 10, padding: "10px 14px", marginBottom: 14, fontSize: 13, display: "flex", justifyContent: "space-between" }}>
              <span>{licenceCount} × {CURRENCY_SYMBOL}{unitPrice.toLocaleString()} / month</span>
              <strong>{CURRENCY_SYMBOL}{monthlyTotal.toLocaleString()}</strong>
            </div>

            <button type="submit" disabled={saving} style={{ ...btnGold, opacity: saving ? 0.7 : 1 }}>
              {saving ? "Saving request..." : "Continue to order summary"}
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
        ) : (
          <div
            style={{
              marginTop: 16,
              background: "#fff",
              border: `1.5px solid ${C.border}`,
              borderRadius: 16,
              padding: 24,
              boxShadow: C.shadow,
            }}
          >
            <div style={{ color: C.success, fontWeight: 700, fontSize: 12, letterSpacing: 2, marginBottom: 8 }}>
              REQUEST RECEIVED
            </div>
            <h1 style={{ fontFamily: "'Outfit'", fontSize: 24, fontWeight: 800, margin: "0 0 8px" }}>
              Order summary
            </h1>
            <p style={{ color: C.textSub, fontSize: 14, marginBottom: 18, lineHeight: 1.6 }}>
              Your registration details have been saved. Review your monthly subscription below and proceed to checkout.
            </p>

            {err && (
              <div role="alert" style={{ color: C.danger, fontSize: 13, marginBottom: 12 }}>
                {err}
              </div>
            )}

            <div style={{ background: C.bg, borderRadius: 12, padding: 16, marginBottom: 18, fontSize: 14, lineHeight: 1.9 }}>
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span style={{ color: C.textSub }}>Company</span>
                <strong>{savedRequest.company_name}</strong>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span style={{ color: C.textSub }}>Admin email</span>
                <strong>{savedRequest.email}</strong>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span style={{ color: C.textSub }}>Commander licences</span>
                <strong>{savedRequest.licence_count}</strong>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span style={{ color: C.textSub }}>Rate per licence</span>
                <span>{CURRENCY_SYMBOL}{unitPrice.toLocaleString()} / month</span>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", borderTop: `1px solid ${C.border}`, marginTop: 8, paddingTop: 8, fontSize: 16 }}>
                <strong>Total due today</strong>
                <strong style={{ color: C.navy }}>
                  {CURRENCY_SYMBOL}{Number(savedRequest.monthly_amount).toLocaleString()}
                </strong>
              </div>
            </div>

            <button onClick={handleCheckout} disabled={checkingOut} style={{ ...btnGold, opacity: checkingOut ? 0.7 : 1 }}>
              {checkingOut ? "Opening checkout..." : "Proceed to checkout"}
            </button>

            <button
              type="button"
              onClick={() => setSavedRequest(null)}
              style={{
                width: "100%",
                marginTop: 10,
                background: "transparent",
                border: "none",
                color: C.textSub,
                fontSize: 13,
                cursor: "pointer",
                padding: 8,
              }}
            >
              ← Edit details
            </button>
          </div>
        )}
      </div>
    </div>
  );
}