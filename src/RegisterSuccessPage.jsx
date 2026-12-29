import { useEffect, useRef, useState } from "react";
import { navigate } from "./lib/nav.js";
import { supabase } from "./supabase.js";
import { C, FontStyles } from "./ui.jsx";

async function extractFunctionError(error) {
  let detail = error?.message || "Could not verify payment.";
  const ctx = error?.context;

  if (ctx && typeof ctx.json === "function") {
    try {
      const payload = await ctx.json();
      if (payload?.error) return payload.error;
      if (payload?.message) return payload.message;
    } catch {
      // Fallback to text below if body isn't JSON
    }
  }

  if (ctx && typeof ctx.text === "function") {
    try {
      const raw = await ctx.text();
      if (raw) {
        try {
          const parsed = JSON.parse(raw);
          if (parsed?.error) return parsed.error;
          if (parsed?.message) return parsed.message;
        } catch {
          return raw;
        }
      }
    } catch {
      // Ignore read errors
    }
  }

  return detail;
}

export default function RegisterSuccessPage() {
  const [state, setState] = useState({ loading: true, error: "", result: null });
  const [copied, setCopied] = useState(false);
  const calledRef = useRef(false);

  useEffect(() => {
    if (calledRef.current) return;
    calledRef.current = true;

    const params = new URLSearchParams(window.location.search);
    const reference = params.get("reference") || params.get("trxref");
    if (!reference) {
      setState({ loading: false, error: "No payment reference found.", result: null });
      return;
    }

    (async () => {
      try {
        const { data, error } = await supabase.functions.invoke("verify-paystack", {
          body: { reference },
        });
        if (error) {
          throw new Error(await extractFunctionError(error));
        }
        if (data?.error) throw new Error(data.error);
        setState({ loading: false, error: "", result: data });
      } catch (err) {
        setState({
          loading: false,
          error: err?.message || "Could not verify payment.",
          result: null,
        });
      }
    })();
  }, []);

  const copyPassword = () => {
    if (!state.result?.tempPassword) return;
    navigator.clipboard.writeText(state.result.tempPassword);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div style={{ fontFamily: "'DM Sans',sans-serif", color: C.text, background: C.bg, minHeight: "100vh", padding: "32px 16px" }}>
      <FontStyles />
      <div style={{ maxWidth: 480, margin: "0 auto", background: "#fff", border: `1.5px solid ${C.border}`, borderRadius: 16, padding: 24, boxShadow: C.shadow }}>
        {state.loading ? (
          <div style={{ textAlign: "center", padding: "24px 0" }}>
            <h1 style={{ fontFamily: "'Outfit'", fontSize: 22, margin: "0 0 8px" }}>Verifying your payment...</h1>
            <p style={{ color: C.textSub, fontSize: 14 }}>Please wait while we set up your administrator account.</p>
          </div>
        ) : state.error ? (
          <div>
            <div style={{ color: C.danger, fontWeight: 700, fontSize: 12, letterSpacing: 2, marginBottom: 8 }}>
              VERIFICATION ERROR
            </div>
            <h1 style={{ fontFamily: "'Outfit'", fontSize: 24, margin: "0 0 8px" }}>We could not verify payment</h1>
            <p style={{ color: C.textSub, fontSize: 14, marginBottom: 18 }}>{state.error}</p>
            <button
              onClick={() => navigate("/register")}
              style={{
                width: "100%",
                border: "none",
                cursor: "pointer",
                borderRadius: 12,
                padding: "13px 22px",
                fontSize: 14,
                fontWeight: 700,
                background: C.navy,
                color: "#fff",
              }}
            >
              Back to registration
            </button>
          </div>
        ) : (
          <div>
            <div style={{ color: C.success, fontWeight: 700, fontSize: 12, letterSpacing: 2, marginBottom: 8 }}>
              PAYMENT SUCCESSFUL
            </div>
            <h1 style={{ fontFamily: "'Outfit'", fontSize: 26, fontWeight: 800, margin: "0 0 8px" }}>
              Your account is ready
            </h1>
            <p style={{ color: C.textSub, fontSize: 14, marginBottom: 18, lineHeight: 1.6 }}>
              <strong>{state.result.companyName}</strong> is active with{" "}
              <strong>{state.result.licenceCount}</strong> monthly commander licence(s). Sign in below and set your permanent password to open your admin dashboard.
            </p>

            <div style={{ background: C.bg, borderRadius: 12, padding: 16, marginBottom: 18, fontSize: 14, lineHeight: 1.9 }}>
              <div>
                <span style={{ color: C.textSub }}>Login email:</span>{" "}
                <strong>{state.result.email}</strong>
              </div>
              {state.result.tempPassword ? (
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, flexWrap: "wrap", marginTop: 6 }}>
                  <span>
                    <span style={{ color: C.textSub }}>Temporary password:</span>{" "}
                    <strong>{state.result.tempPassword}</strong>
                  </span>
                  <button
                    type="button"
                    onClick={copyPassword}
                    style={{
                      border: `1px solid ${C.border}`,
                      background: "#fff",
                      borderRadius: 8,
                      padding: "4px 10px",
                      fontSize: 12,
                      fontWeight: 700,
                      cursor: "pointer",
                    }}
                  >
                    {copied ? "Copied!" : "Copy"}
                  </button>
                </div>
              ) : (
                <p style={{ fontSize: 13, color: C.textSub, margin: "8px 0 0" }}>
                  This payment was already verified earlier. Use your email to sign in.
                </p>
              )}
            </div>

            <button
              onClick={() => navigate("/login")}
              style={{
                width: "100%",
                border: "none",
                cursor: "pointer",
                borderRadius: 12,
                padding: "13px 22px",
                fontSize: 14,
                fontWeight: 700,
                background: `linear-gradient(135deg,${C.gold},${C.goldDark})`,
                color: "#fff",
                boxShadow: "0 4px 16px rgba(240,165,0,.32)",
              }}
            >
              Go to Login
            </button>
          </div>
        )}
      </div>
    </div>
  );
}