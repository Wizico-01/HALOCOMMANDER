import { useState } from "react";
import { navigate } from "./lib/nav.js";
import { supabase } from "./supabase.js";
import { C, FontStyles } from "./ui.jsx";
import { CORPORATE_ENQUIRY_PATH } from "./HomePage.jsx";

const go = (p) => (e) => {
  e.preventDefault();
  window.scrollTo(0, 0);
  navigate(p);
};

export default function RegisterPage() {
  const [f, setF] = useState({
    company: "",
    name: "",
    email: "",
    phone: "",
    password: "",
  });
  const [err, setErr] = useState("");
  const [saving, setSaving] = useState(false);
  const [registered, setRegistered] = useState(null);

  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  const submitForm = async (e) => {
    e.preventDefault();
    setErr("");

    const companyName = f.company.trim();
    const fullName = f.name.trim();
    const email = f.email.trim().toLowerCase();
    const phone = f.phone.trim() || null;

    if (!companyName || !fullName || !/^\S+@\S+\.\S+$/.test(email)) {
      setErr("Please enter your company name, full name and a valid work email.");
      return;
    }
    if (!f.password || f.password.length < 8) {
      setErr("Please create a password of at least 8 characters.");
      return;
    }

    setSaving(true);
    try {
      // 1. Create the company admin Auth user
      const { data: authData, error: authError } = await supabase.auth.signUp({
        email,
        password: f.password,
        options: {
          data: {
            full_name: fullName,
            company_name: companyName,
          },
        },
      });

      if (authError) throw authError;
      const userId = authData?.user?.id;
      if (!userId) {
        throw new Error("Could not create admin account. Please try again.");
      }

      // 2. Create the company record
      const slug =
        companyName
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/^-+|-+$/g, "")
          .slice(0, 40) +
        "-" +
        Math.random().toString(36).slice(2, 6);

      const { data: company, error: companyError } = await supabase
        .from("companies")
        .insert({
          name: companyName,
          slug,
          licence_limit: 3,
        })
        .select()
        .single();

      if (companyError) throw companyError;

      // 3. Create the company_admin profile linked to this company
      const { error: profileError } = await supabase
        .from("user_profiles")
        .insert({
          id: userId,
          company_id: company.id,
          full_name: fullName,
          email,
          phone,
          role: "company_admin",
          status: "active",
          must_change_password: false,
        });

      if (profileError) throw profileError;

      // 4. Automatically provision the 7-day free trial with 3 commander licences
      const { error: trialError } = await supabase.rpc(
        "start_free_trial_for_company",
        {
          p_company_id: company.id,
          p_admin_user_id: userId,
        }
      );

      if (trialError) throw trialError;

      setRegistered({
        companyName: company.name,
        companyCode: company.slug,
        email,
      });
    } catch (error) {
      setErr(
        error.message || "Could not complete free trial registration. Please try again."
      );
    } finally {
      setSaving(false);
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
    <div
      style={{
        fontFamily: "'DM Sans',sans-serif",
        color: C.text,
        background: C.bg,
        minHeight: "100vh",
        padding: "32px 16px",
      }}
    >
      <FontStyles />
      <div style={{ maxWidth: 480, margin: "0 auto" }}>
        <a
          href="/"
          onClick={go("/")}
          style={{ color: C.textSub, fontSize: 13, textDecoration: "none" }}
        >
          ← Back to home
        </a>

        {!registered ? (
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
            <div
              style={{
                color: C.goldDark,
                fontWeight: 700,
                fontSize: 12,
                letterSpacing: 2,
                marginBottom: 8,
              }}
            >
              7-DAY FREE TRIAL
            </div>
            <h1
              style={{
                fontFamily: "'Outfit'",
                fontSize: 26,
                fontWeight: 800,
                margin: "0 0 10px",
              }}
            >
              Register your company
            </h1>
            <p
              style={{
                color: C.textSub,
                fontSize: 14,
                marginBottom: 18,
                lineHeight: 1.6,
              }}
            >
              Create your company admin account to start your 7-day free trial immediately.
            </p>

            {/* Automatic 3-licence trial badge (replaces manual licence selector) */}
            <div
              style={{
                background: C.bg,
                border: `1px solid ${C.border}`,
                borderRadius: 10,
                padding: "12px 14px",
                marginBottom: 16,
                fontSize: 13,
                lineHeight: 1.5,
              }}
            >
              <strong style={{ color: C.navy }}>Included automatically:</strong>{" "}
              <strong>3 Commander licences</strong> active for <strong>7 days</strong> — no card
              required today. After 7 days, you can subscribe to a monthly package right inside
              your Admin Dashboard.
            </div>

            {err && (
              <div
                role="alert"
                style={{ color: C.danger, fontSize: 13, marginBottom: 12 }}
              >
                {err}
              </div>
            )}

            <input
              style={inp}
              placeholder="Company name"
              value={f.company}
              onChange={set("company")}
            />
            <input
              style={inp}
              placeholder="Your full name"
              value={f.name}
              onChange={set("name")}
            />
            <input
              style={inp}
              type="email"
              placeholder="Work email"
              value={f.email}
              onChange={set("email")}
            />
            <input
              style={inp}
              type="tel"
              placeholder="Phone (optional)"
              value={f.phone}
              onChange={set("phone")}
            />
            <input
              style={inp}
              type="password"
              placeholder="Create password (min. 8 characters)"
              value={f.password}
              onChange={set("password")}
            />

            <button
              type="submit"
              disabled={saving}
              style={{ ...btnGold, opacity: saving ? 0.7 : 1 }}
            >
              {saving ? "Setting up your 7-day trial..." : "Start 7-Day Free Trial"}
            </button>

            <p
              style={{
                textAlign: "center",
                marginTop: 14,
                fontSize: 13,
                color: C.textSub,
              }}
            >
              Need custom enterprise billing?{" "}
              <a
                href={CORPORATE_ENQUIRY_PATH}
                onClick={go(CORPORATE_ENQUIRY_PATH)}
                style={{ color: C.goldDark, fontWeight: 700, textDecoration: "none" }}
              >
                Contact Sales
              </a>
              {" · "}
              <a
                href="/login"
                onClick={go("/login")}
                style={{ color: C.goldDark, fontWeight: 700, textDecoration: "none" }}
              >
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
            <div
              style={{
                color: C.success,
                fontWeight: 700,
                fontSize: 12,
                letterSpacing: 2,
                marginBottom: 8,
              }}
            >
              FREE TRIAL ACTIVATED
            </div>
            <h1
              style={{
                fontFamily: "'Outfit'",
                fontSize: 24,
                fontWeight: 800,
                margin: "0 0 8px",
              }}
            >
              Welcome to RAFEL Global
            </h1>
            <p
              style={{
                color: C.textSub,
                fontSize: 14,
                marginBottom: 18,
                lineHeight: 1.6,
              }}
            >
              Your 7-day free trial is live with <strong>3 Commander licences</strong>. Sign in
              to your Admin Dashboard to assign your commanders.
            </p>

            <div
              style={{
                background: C.bg,
                borderRadius: 12,
                padding: 16,
                marginBottom: 18,
                fontSize: 14,
                lineHeight: 1.9,
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span style={{ color: C.textSub }}>Company</span>
                <strong>{registered.companyName}</strong>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span style={{ color: C.textSub }}>Company code</span>
                <strong>{registered.companyCode}</strong>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span style={{ color: C.textSub }}>Admin email</span>
                <strong>{registered.email}</strong>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span style={{ color: C.textSub }}>Trial licences</span>
                <strong>3 Commanders (7 days)</strong>
              </div>
            </div>

            <button
              type="button"
              onClick={go("/login")}
              style={btnGold}
            >
              Go to Admin Login
            </button>
          </div>
        )}
      </div>
    </div>
  );
}