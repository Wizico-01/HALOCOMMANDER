// Shared design primitives: same palette, fonts and look as the existing RAFEL screens.
import { useState } from "react";
import { Eye, EyeOff, AlertTriangle, Check, Info, X } from "lucide-react";

export const C = {
  white: "#ffffff", bg: "#f5f6fa", bgCard: "#ffffff",
  navy: "#0d1b3e", navyLight: "#1a2d55",
  gold: "#f0a500", goldLight: "#ffc233", goldDark: "#c47f00",
  goldBg: "rgba(240,165,0,0.08)", goldBorder: "rgba(240,165,0,0.25)",
  border: "#e8eaef", text: "#0d1b3e", textSub: "#6b7fa8", textMuted: "#a0aec0",
  danger: "#e53e3e", dangerBg: "rgba(229,62,62,0.06)",
  success: "#38a169", successBg: "rgba(56,161,105,0.06)",
  shadow: "0 1px 3px rgba(13,27,62,0.08), 0 4px 16px rgba(13,27,62,0.06)",
  shadowMd: "0 4px 24px rgba(13,27,62,0.12)",
  shadowLg: "0 8px 40px rgba(13,27,62,0.16)",
};

export function FontStyles() {
  return (
    <style>{`
      @import url('https://fonts.googleapis.com/css2?family=Outfit:wght@400;500;600;700;800;900&family=DM+Sans:wght@300;400;500;600;700&display=swap');
      * { box-sizing: border-box; margin: 0; padding: 0; }
      input, select, button { font-family: inherit; }
      input::placeholder { color: #c0c8d8; }
      input:focus, select:focus { border-color: #f0a500 !important; box-shadow: 0 0 0 3px rgba(240,165,0,0.12) !important; outline: none; }
      @keyframes fadeUp { from { opacity:0; transform:translateY(20px); } to { opacity:1; transform:translateY(0); } }
      .au { animation: fadeUp 0.5s cubic-bezier(0.22,1,0.36,1) both; }
    `}</style>
  );
}

export function RafelLogo({ size = 48, height }) {
  const h = height || size;
  return (
    <img
      src="/logo.png"
      alt="RAFEL"
      style={{
        height: h,
        width: "auto",
        maxWidth: "100%",
        objectFit: "contain",
        display: "block",
      }}
    />
  );
}

export const inpStyle = (ex = {}) => ({
  width: "100%", padding: "12px 14px", background: C.white, border: `1.5px solid ${C.border}`,
  borderRadius: 10, color: C.text, fontSize: 14, fontFamily: "'DM Sans', sans-serif",
  fontWeight: 400, outline: "none", transition: "border 0.2s", ...ex,
});

const labelStyle = { display: "block", fontSize: 11, fontWeight: 600, color: C.textSub, letterSpacing: 1, marginBottom: 6, fontFamily: "'DM Sans'" };

export function Input({ label, hint, ...props }) {
  return (
    <div style={{ marginBottom: 16 }}>
      {label && <label style={labelStyle}>{label}</label>}
      <input style={inpStyle()} {...props} />
      {hint && <p style={{ fontSize: 11, color: C.textMuted, marginTop: 4, fontFamily: "'DM Sans'" }}>{hint}</p>}
    </div>
  );
}

export function PwInput({ label, value, onChange, placeholder, onKeyDown, autoComplete, hint }) {
  const [show, setShow] = useState(false);
  return (
    <div style={{ marginBottom: 16 }}>
      {label && <label style={labelStyle}>{label}</label>}
      <div style={{ position: "relative" }}>
        <input type={show ? "text" : "password"} value={value} onChange={onChange}
          placeholder={placeholder || "••••••••"} onKeyDown={onKeyDown} autoComplete={autoComplete}
          style={inpStyle({ paddingRight: 44 })} />
        <button type="button" onClick={() => setShow((p) => !p)} aria-label={show ? "Hide password" : "Show password"}
          style={{ position: "absolute", right: 12, top: "50%", transform: "translateY(-50%)", background: "none", border: "none", cursor: "pointer", display: "inline-flex", alignItems: "center", color: C.textMuted }}>
          {show ? <EyeOff size={17} strokeWidth={1.9} /> : <Eye size={17} strokeWidth={1.9} />}
        </button>
      </div>
      {hint && <p style={{ fontSize: 11, color: C.textMuted, marginTop: 4, fontFamily: "'DM Sans'" }}>{hint}</p>}
    </div>
  );
}

export function Btn({ children, onClick, variant = "primary", disabled, style: s = {}, icon, type = "button" }) {
  const base = {
    display: "flex", alignItems: "center", justifyContent: "center", gap: 8, width: "100%",
    padding: "13px 20px", borderRadius: 12, fontSize: 13, fontWeight: 700, letterSpacing: 0.5,
    cursor: disabled ? "not-allowed" : "pointer", fontFamily: "'DM Sans'", border: "none",
    transition: "all 0.2s", opacity: disabled ? 0.55 : 1, ...s,
  };
  const variants = {
    primary: { background: `linear-gradient(135deg, ${C.navy}, ${C.navyLight})`, color: C.white, boxShadow: "0 4px 16px rgba(13,27,62,0.25)" },
    gold: { background: `linear-gradient(135deg, ${C.gold}, ${C.goldDark})`, color: C.white, boxShadow: "0 4px 16px rgba(240,165,0,0.35)" },
    danger: { background: `linear-gradient(135deg, ${C.danger}, #c53030)`, color: C.white, boxShadow: "0 4px 16px rgba(229,62,62,0.3)" },
    outline: { background: C.white, color: C.navy, border: `1.5px solid ${C.border}`, boxShadow: C.shadow },
  };
  return (
    <button type={type} onClick={disabled ? undefined : onClick} disabled={disabled} style={{ ...base, ...variants[variant] }}>
      {icon && <span style={{ display: "inline-flex", alignItems: "center" }}>{icon}</span>}{children}
    </button>
  );
}

export function Card({ children, style: s = {} }) {
  return <div style={{ background: C.bgCard, border: `1.5px solid ${C.border}`, borderRadius: 16, padding: 20, boxShadow: C.shadow, ...s }}>{children}</div>;
}

export function AlertBox({ type = "error", children, onClose }) {
  const cfg = {
    error: [C.danger, C.dangerBg, AlertTriangle],
    success: [C.success, C.successBg, Check],
    info: [C.gold, C.goldBg, Info],
  };
  const [color, bg, Icon] = cfg[type] || cfg.error;
  return (
    <div role={type === "error" ? "alert" : "status"} style={{ background: bg, border: `1px solid ${color}33`, borderRadius: 10, padding: "12px 16px", marginBottom: 16, display: "flex", alignItems: "flex-start", gap: 10 }}>
      <Icon size={16} color={color} strokeWidth={2.2} style={{ flexShrink: 0, marginTop: 1 }} />
      <span style={{ fontSize: 13, color, fontFamily: "'DM Sans'", flex: 1, lineHeight: 1.5 }}>{children}</span>
      {onClose && (
        <button type="button" onClick={onClose} aria-label="Dismiss" style={{ background: "none", border: "none", cursor: "pointer", color, display: "inline-flex", alignItems: "center", padding: 0 }}>
          <X size={16} strokeWidth={2.2} />
        </button>
      )}
    </div>
  );
}

export function Modal({ title, children, onClose }) {
  return (
    <div style={{ position: "fixed", inset: 0, background: "rgba(13,27,62,0.55)", display: "flex", alignItems: "center", justifyContent: "center", padding: 16, zIndex: 1000 }}
      onMouseDown={(e) => { if (e.target === e.currentTarget && onClose) onClose(); }}>
      <div role="dialog" aria-label={title} style={{ background: C.white, borderRadius: 18, padding: 24, width: "100%", maxWidth: 440, maxHeight: "90vh", overflowY: "auto", boxShadow: C.shadowLg }}>
        <div style={{ fontFamily: "'Outfit'", fontSize: 18, fontWeight: 800, color: C.navy, marginBottom: 16 }}>{title}</div>
        {children}
      </div>
    </div>
  );
}

export function BrandHeader({ subtitle = "JOURNEY MANAGEMENT" }) {
  return (
    <div className="au" style={{ textAlign: "center", marginBottom: 28 }}>
      <div
        style={{
          display: "inline-flex",
          alignItems: "center",
          justifyContent: "center",
          padding: "14px 22px",
          background: C.navy,
          borderRadius: 20,
          marginBottom: 14,
          boxShadow: C.shadowLg,
        }}
      >
        <RafelLogo height={44} />
      </div>
      <div style={{ fontSize: 12, color: C.textSub, fontFamily: "'DM Sans'", letterSpacing: 1 }}>{subtitle}</div>
    </div>
  );
}

export function Page({ children, maxWidth = 400 }) {
  return (
    <div style={{ minHeight: "100vh", background: C.bg, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: "24px 16px", fontFamily: "'DM Sans', sans-serif" }}>
      <FontStyles />
      <div style={{ width: "100%", maxWidth }}>{children}</div>
    </div>
  );
}