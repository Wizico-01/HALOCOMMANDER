import { useState } from "react";
import { navigate } from "./lib/nav.js";
import { C, RafelLogo, FontStyles } from "./ui.jsx";
import {
  Car,
  Shield,
  Plane,
  Building2,
  Star,
  Radio,
  AlertTriangle,
  MapPin,
  Monitor,
  Users,
  Lock,
  Smartphone,
  UserCheck,
  Play,
} from "lucide-react";

// ── EDIT THESE ────────────────────────────────────────────────────────────────
export const CONTACT_EMAIL = "hello@yourcompany.com";
export const CONTACT_WHATSAPP = "2340000000000"; // international format, no + or spaces
// Add your real media here. Leave "" to show the built-in illustration / placeholder.
// Images: put files in /public/images/ and use "/images/name.jpg". Videos: a YouTube link or "/videos/name.mp4".
export const MEDIA = {
  photos: { escort: "", control: "", commander: "" },
  videos: [
    { title: "Platform overview", url: "" },
    { title: "Panic alert in action", url: "" },
  ],
};

const SERVICES = [
  [Car, "Escort & convoy operations", "Track every escort movement from pickup to destination with timestamped legs."],
  [Shield, "Executive protection", "Keep protection details accountable and visible to your control room in real time."],
  [Plane, "Airport pickups & drop-offs", "Log arrivals, passenger pickups and onward legs the moment they happen."],
  [Building2, "Corporate staff transport", "Run scheduled staff movements with a clear record of every trip."],
  [Star, "VIP & high-risk movements", "Combine live location with a one-tap panic alarm for the moments that matter."],
];
const FEATURES = [
  [Radio, "One-tap situation reports", "Departure and arrival logged in seconds, times stamped automatically."],
  [AlertTriangle, "Panic button that always works", "Confirmed tap, loud control-room alarm, never disabled by billing."],
  [MapPin, "Live location sharing", "See where every team is and open it straight in maps."],
  [Monitor, "Real-time control room", "Every task, location and alert updating live. Search and filter."],
  [Users, "You control every account", "Administrators create, reset, suspend and remove commander logins."],
  [Lock, "Company-level isolation", "Your data is separated from every other company at the database."],
];
const ROLES = [
  ["Commanders", Smartphone, ["Log departures and arrivals", "Share live location", "Raise a panic alert", "Browse their task history"]],
  ["Control room", Monitor, ["Live view of all operations", "Instant panic alarm", "Search and filter tasks", "Always free, no licence"]],
  ["Company admins", UserCheck, ["Create commander accounts", "Reset passwords, end sessions", "See licences in use", "Always free, no licence"]],
];
const SECURITY = [
  ["Tenant isolation", "Each company is walled off at the database, not just in the screen."],
  ["Admin-controlled access", "No public sign-up. Only your administrators create accounts."],
  ["Forced password change", "Temporary passwords must be replaced at first login, enforced by the server."],
  ["Panic never switched off", "Emergency alerts keep working even if a payment is late."],
  ["Audit log", "Account creation, resets and changes are recorded permanently."],
  ["Instant revocation", "Deactivate someone and their access ends immediately."],
];
const STEPS = [["1", "Register your company", "Tell us about your operation and team size."], ["2", "Add your commanders", "Accounts in minutes, temporary password each."], ["3", "Teams report live", "Reports, location and panic from any phone."], ["4", "Control room responds", "Monitor everything and act instantly."]];
const INCLUDED = ["Control room dashboard (free)", "Company administrators (free)", "Panic alerts & alarm", "Live location sharing", "Situation reports & task history", "Audit log & access controls"];
const FAQ = [
  ["How does pricing work?", "One licence per commander, billed monthly or yearly. Buy any number (3, 7, 12, 20 or more) and add more any time. There are no fixed packages."],
  ["Do we pay for the control room or administrators?", "No. Both are included free with every subscription."],
  ["What if a payment is late?", "A grace period keeps your commanders working. The panic button is never disabled for billing reasons."],
  ["Do commanders need to install anything?", "No app store. They open the link on their phone and add it to the home screen."],
  ["Can other companies see our data?", "No. Each company is isolated at the database level."],
];

const CSS = `
html{scroll-behavior:smooth}.mk{font-family:'DM Sans',sans-serif;color:${C.text};background:#fff}.mk a{text-decoration:none}
.mk-wrap{max-width:1120px;margin:0 auto;padding:0 20px}
.mk-nav{position:sticky;top:0;z-index:50;background:${C.navy};box-shadow:0 2px 16px rgba(13,27,62,.25)}
.mk-nav .mk-wrap{display:flex;align-items:center;justify-content:space-between;height:64px;gap:12px}
.mk-links{display:flex;gap:20px}.mk-links a{color:rgba(255,255,255,.75);font-size:13px;font-weight:600}
.mk-btn{display:inline-block;border:none;cursor:pointer;border-radius:12px;padding:13px 22px;font-size:14px;font-weight:700;font-family:inherit}
.mk-gold{background:linear-gradient(135deg,${C.gold},${C.goldDark});color:#fff;box-shadow:0 4px 16px rgba(240,165,0,.35)}
.mk-ghost{background:transparent;color:#fff;border:1.5px solid rgba(255,255,255,.35)}.mk-ghost-dark{background:#fff;color:${C.navy};border:1.5px solid ${C.border}}
.mk-hero{background:radial-gradient(circle at 80% 0%,#1a2d55,${C.navy} 60%);color:#fff;padding:76px 0 84px}
.mk-hero h1{font-family:'Outfit';font-size:clamp(32px,5.5vw,54px);font-weight:900;line-height:1.08;letter-spacing:-1px}
.mk-hero p{font-size:clamp(16px,2.2vw,18px);line-height:1.6;color:rgba(255,255,255,.75);margin:18px 0 28px;max-width:560px}
.mk-split{display:grid;grid-template-columns:1fr 1fr;gap:48px;align-items:center}.mk-rev .mk-media{order:-1}
.mk-cta{display:flex;gap:12px;flex-wrap:wrap}.mk-sec{padding:72px 0}.mk-alt{background:${C.bg}}
.mk-h2{font-family:'Outfit';font-size:clamp(26px,4vw,38px);font-weight:800;letter-spacing:-.5px;margin-bottom:10px}
.mk-sub{color:${C.textSub};font-size:16px;line-height:1.65;max-width:640px;margin-bottom:34px}
.mk-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(250px,1fr));gap:18px}
.mk-card{background:#fff;border:1.5px solid ${C.border};border-radius:16px;padding:24px;box-shadow:${C.shadow}}
.mk-card h3{font-family:'Outfit';font-size:18px;margin:10px 0 8px}.mk-card p{color:${C.textSub};font-size:14px;line-height:1.65}
.mk-num{width:38px;height:38px;border-radius:50%;background:${C.navy};color:${C.gold};display:flex;align-items:center;justify-content:center;font-weight:800}
.mk-img{width:100%;border-radius:18px;box-shadow:${C.shadowMd};display:block;background:${C.navy}}
.mk-vid{position:relative;padding-top:56.25%;border-radius:16px;overflow:hidden;background:${C.navy};box-shadow:${C.shadowMd}}
.mk-vid>*{position:absolute;inset:0;width:100%;height:100%;border:0}
.mk-ph{display:flex;flex-direction:column;align-items:center;justify-content:center;color:rgba(255,255,255,.7);font-size:13px;gap:8px}
.mk-ck{list-style:none;padding:0}.mk-ck li{padding:6px 0;font-size:14px;color:${C.textSub}}.mk-ck li:before{content:"✓ ";color:${C.success};font-weight:800}
.mk-bad li:before{content:"✕ ";color:${C.danger}}
.mk-price{background:${C.navy};color:#fff;border-radius:24px;padding:44px 28px}
.mk-faq{border-bottom:1px solid ${C.border};padding:18px 0;cursor:pointer}.mk-faq b{display:flex;justify-content:space-between;font-size:16px}
.mk-faq p{color:${C.textSub};font-size:14px;line-height:1.65;margin-top:10px}
.mk-foot{background:${C.navy};color:rgba(255,255,255,.6);padding:40px 0;font-size:13px}.mk-foot a{color:rgba(255,255,255,.8)}
@media(max-width:820px){.mk-links{display:none}.mk-split{grid-template-columns:1fr;gap:28px}.mk-rev .mk-media{order:0}.mk-hero{padding:52px 0 60px}.mk-sec{padding:52px 0}}
`;

// ── Built-in illustrations (used until you add real photos) ──────────────────
const Svg = ({ children, h = 300 }) => <svg className="mk-img" viewBox={`0 0 400 ${h}`} role="img" aria-hidden="true">{children}</svg>;
const gold = C.gold, light = "#1a2d55";
function DashArt() {
  return (
    <Svg h={246}>
      <rect width="400" height="246" fill={C.navy} />
      {[0, 1, 2, 3].map((i) => (
        <g key={i}>
          <rect x={16 + i * 94} y="24" width="86" height="52" rx="8" fill={light} />
          <rect x={28 + i * 94} y="36" width="30" height="8" rx="4" fill={gold} />
          <rect x={28 + i * 94} y="52" width="50" height="14" rx="4" fill="#fff" opacity=".85" />
        </g>
      ))}
      {[0, 1, 2, 3, 4].map((i) => (
        <g key={i}>
          <rect x="16" y={88 + i * 30} width="368" height="24" rx="6" fill={light} />
          <rect x="28" y={96 + i * 30} width="90" height="8" rx="4" fill="#fff" opacity=".7" />
          <rect x="320" y={95 + i * 30} width="48" height="10" rx="5" fill={i % 2 ? "#38a169" : gold} />
        </g>
      ))}
    </Svg>
  );
}
function PhoneArt() {
  return <Svg><rect width="400" height="300" fill={C.bg} /><rect x="130" y="12" width="140" height="276" rx="22" fill={C.navy} /><rect x="140" y="30" width="120" height="240" rx="12" fill="#fff" />
    <rect x="140" y="30" width="120" height="28" rx="12" fill={C.navy} /><rect x="150" y="68" width="100" height="40" rx="8" fill={C.goldBg} stroke={gold} />
    <rect x="150" y="116" width="100" height="22" rx="6" fill="#fde8e8" /><rect x="150" y="144" width="100" height="22" rx="6" fill="#e6f4ec" />
    <rect x="150" y="176" width="100" height="26" rx="8" fill="#e53e3e" /><circle cx="200" cy="236" r="18" fill="#e53e3e" /><circle cx="200" cy="236" r="6" fill="#fff" /></Svg>;
}
function MapArt() {
  return <Svg><rect width="400" height="300" fill="#e9eef7" />{[60, 120, 180, 240].map((y) => <line key={y} x1="0" x2="400" y1={y} y2={y} stroke="#d5deee" />)}{[80, 160, 240, 320].map((x) => <line key={x} y1="0" y2="300" x1={x} x2={x} stroke="#d5deee" />)}
    <path d="M40 250 C120 220 140 120 220 140 S330 60 360 40" stroke={C.navy} strokeWidth="5" fill="none" strokeDasharray="10 8" />
    <circle cx="40" cy="250" r="9" fill="#38a169" /><circle cx="360" cy="40" r="9" fill="#e53e3e" /><circle cx="220" cy="140" r="14" fill={gold} stroke="#fff" strokeWidth="3" /></Svg>;
}
function Photo({ src, art, alt }) { return src ? <img className="mk-img" src={src} alt={alt} loading="lazy" /> : art; }

function Video({ title, url }) {
  const yt = /(?:youtu\.be\/|v=)([\w-]{11})/.exec(url || "");
  return (
    <div>
      <div className="mk-vid">
        {!url ? <div className="mk-ph"><Play size={38} strokeWidth={1.8} />Video coming soon</div>
          : yt ? <iframe src={`https://www.youtube.com/embed/${yt[1]}`} title={title} allowFullScreen loading="lazy" />
          : <video src={url} controls preload="metadata" />}
      </div>
      <div style={{ fontWeight: 700, marginTop: 10, fontSize: 15 }}>{title}</div>
    </div>
  );
}

const go = (p) => (e) => { e.preventDefault(); window.scrollTo(0, 0); navigate(p); };
const Cta = ({ dark }) => (
  <div className="mk-cta">
    <a href="/register" className="mk-btn mk-gold" onClick={go("/register")}>Register your company</a>
    <a href="/login" className={`mk-btn ${dark ? "mk-ghost-dark" : "mk-ghost"}`} onClick={go("/login")}>Admin login</a>
  </div>
);
const Row = ({ rev, tag, title, text, pts, media }) => (
  <div className={`mk-split ${rev ? "mk-rev" : ""}`} style={{ marginBottom: 64 }}>
    <div><div style={{ color: C.goldDark, fontWeight: 700, fontSize: 12, letterSpacing: 2, marginBottom: 8 }}>{tag}</div>
      <div className="mk-h2">{title}</div><p className="mk-sub" style={{ marginBottom: 14 }}>{text}</p>
      <ul className="mk-ck">{pts.map((p) => <li key={p}>{p}</li>)}</ul></div>
    <div className="mk-media">{media}</div>
  </div>
);

export default function HomePage() {
  const [open, setOpen] = useState(0);
  return (
    <div className="mk">
      <FontStyles /><style>{CSS}</style>
      <header className="mk-nav"><div className="mk-wrap">
        <a href="/" onClick={go("/")} style={{ display: "flex", alignItems: "center" }}>
          <RafelLogo height={36} />
        </a>
        <nav className="mk-links"><a href="#services">Services</a><a href="#features">Features</a><a href="#video">Video</a><a href="#pricing">Pricing</a><a href="#faq">FAQ</a></nav>
        <div style={{ display: "flex", gap: 8 }}>
          <a href="/login" className="mk-btn mk-ghost" style={{ padding: "9px 16px", fontSize: 13 }} onClick={go("/login")}>Admin login</a>
          <a href="/register" className="mk-btn mk-gold" style={{ padding: "9px 16px", fontSize: 13 }} onClick={go("/register")}>Register</a>
        </div>
      </div></header>

      <section className="mk-hero"><div className="mk-wrap mk-split">
        <div>
          <h1>Connecting Field Operations to Command Centers.</h1>
          <p>A centralized situation-reporting platform that connects organizations field commanders and control rooms through one coordinated system.</p><Cta /></div>
      </div></section>

      <section className="mk-sec" id="services"><div className="mk-wrap">
        <div className="mk-h2">Built for every kind of secure movement</div>
        <div className="mk-sub">Whatever you move and wherever you move it, RAFEL gives your team and your control room one shared picture.</div>
        <div className="mk-grid">{SERVICES.map(([Icon, t, d]) => <div className="mk-card" key={t}><Icon size={28} color={C.navy} strokeWidth={1.9} /><h3>{t}</h3><p>{d}</p></div>)}</div>
      </div></section>

      <section className="mk-sec mk-alt"><div className="mk-wrap"><div className="mk-split" style={{ alignItems: "stretch" }}>
        <div className="mk-card" style={{ borderColor: gold }}><h3 style={{ color: C.success }}>With RAFEL</h3><ul className="mk-ck">{["Every movement saved and reported in one live system", "Times and legs recorded automatically", "Panic alarm reaches the control room instantly", "Full history one click away"].map((x) => <li key={x}>{x}</li>)}</ul></div>
      </div></div></section>

      <section className="mk-sec" id="features"><div className="mk-wrap">
        <Row tag="FOR COMMANDERS" title="Reporting that takes seconds" text="Commanders log each movement with a tap while keeping their eyes on the job. The movement log builds itself." pts={["Departure and arrival timestamped automatically", "Works from any phone, no app store", "Full task history for every commander"]} media={<Photo src={MEDIA.photos.commander} art={<PhoneArt />} alt="Commander app" />} />
        <Row rev tag="LIVE LOCATION" title="See every team on the map" text="One tap shares a commander's position with the control room, who can open it straight in maps." pts={["Position updates in real time", "Control room sees who is sharing", "Stop sharing at any time"]} media={<Photo src={MEDIA.photos.escort} art={<MapArt />} alt="Live location map" />} />
        <Row tag="FOR THE CONTROL ROOM" title="An emergency never goes unseen" text="Every task, location and alert in one live dashboard. A panic alert triggers a loud alarm and shows who needs help." pts={["Instant alarm for panic alerts", "Search and filter every operation", "Responded alerts are recorded"]} media={<DashArt />} />
        <div className="mk-grid">{FEATURES.map(([Icon, t, d]) => <div className="mk-card" key={t}><Icon size={24} color={C.goldDark} strokeWidth={1.9} /><h3>{t}</h3><p>{d}</p></div>)}</div>
      </div></section>

      <section className="mk-sec mk-alt" id="video"><div className="mk-wrap">
        <div className="mk-h2">See it in action</div><div className="mk-sub">Short walkthroughs of the commander app and the control room.</div>
        <div className="mk-grid" style={{ gridTemplateColumns: "repeat(auto-fit,minmax(300px,1fr))" }}>{MEDIA.videos.map((v) => <Video key={v.title} {...v} />)}</div>
      </div></section>

      <section className="mk-sec"><div className="mk-wrap">
        <div className="mk-h2">One platform, three roles</div><div className="mk-sub">Everyone gets exactly the screen they need.</div>
        <div className="mk-grid">{ROLES.map(([t, Icon, pts]) => <div className="mk-card" key={t}><Icon size={28} color={C.navy} strokeWidth={1.9} /><h3>{t}</h3><ul className="mk-ck">{pts.map((p) => <li key={p}>{p}</li>)}</ul></div>)}</div>
      </div></section>

      <section className="mk-sec mk-alt"><div className="mk-wrap">
        <div className="mk-h2">Security you can explain to your clients</div><div className="mk-sub">Built for operations where trust matters.</div>
        <div className="mk-grid">{SECURITY.map(([t, d]) => <div className="mk-card" key={t}><h3 style={{ display: "flex", alignItems: "center", gap: 8 }}><Lock size={17} color={C.navy} strokeWidth={2} />{t}</h3><p>{d}</p></div>)}</div>
      </div></section>

      <section className="mk-sec"><div className="mk-wrap">
        <div className="mk-h2">Up and running in four steps</div><div className="mk-sub">No hardware and no long setup. Your commanders only need a phone.</div>
        <div className="mk-grid">{STEPS.map(([n, t, d]) => <div className="mk-card" key={n}><div className="mk-num">{n}</div><h3>{t}</h3><p>{d}</p></div>)}</div>
      </div></section>

      <section className="mk-sec mk-alt" id="pricing"><div className="mk-wrap"><div className="mk-price mk-split">
        <div><div style={{ color: gold, fontWeight: 700, letterSpacing: 2, fontSize: 12, marginBottom: 12 }}>SIMPLE PRICING</div>
          <div className="mk-h2" style={{ color: "#fff" }}>Pay only for the commanders you use</div>
          <p style={{ color: "rgba(255,255,255,.75)", lineHeight: 1.65, marginBottom: 24 }}>One licence per commander, billed monthly or yearly. Choose any number and add more as you grow. No fixed packages.</p>
          <a href="/register" className="mk-btn mk-gold" onClick={go("/register")}>Get started</a></div>
        <ul className="mk-ck" style={{ color: "#fff" }}>{INCLUDED.map((x) => <li key={x} style={{ color: "#fff", fontSize: 15 }}>{x}</li>)}</ul>
      </div></div></section>

      <section className="mk-sec" id="faq"><div className="mk-wrap" style={{ maxWidth: 760 }}>
        <div className="mk-h2">Questions, answered</div>
        <div style={{ marginTop: 24 }}>{FAQ.map(([q, a], i) => <div className="mk-faq" key={q} onClick={() => setOpen(open === i ? -1 : i)}><b>{q}<span style={{ color: gold }}>{open === i ? "−" : "+"}</span></b>{open === i && <p>{a}</p>}</div>)}</div>
      </div></section>

      <section className="mk-sec mk-alt"><div className="mk-wrap" style={{ textAlign: "center" }}>
        <div className="mk-h2">Ready to see your whole operation live?</div>
        <div className="mk-sub" style={{ margin: "0 auto 28px" }}>Register your company and we will get you set up.</div>
        <div style={{ display: "flex", justifyContent: "center" }}><Cta dark /></div>
      </div></section>

      <footer className="mk-foot"><div className="mk-wrap" style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: 14 }}>
        <span>© {new Date().getFullYear()} Rafel Global. All rights reserved.</span>
        <span><a href="#features">Features</a> · <a href="#pricing">Pricing</a> · <a href="/register" onClick={go("/register")}>Register</a> · <a href="/login" onClick={go("/login")}>Admin login</a> · <a href={`mailto:${CONTACT_EMAIL}`}>Contact</a></span>
      </div></footer>
    </div>
  );
}

// Registration REQUEST page: opens a pre-filled email to you (no backend needed yet).
export function RegisterPage() {
  const [f, setF] = useState({ company: "", name: "", email: "", phone: "", commanders: "" });
  const [err, setErr] = useState("");
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const submit = (e) => {
    e.preventDefault();
    if (!f.company.trim() || !f.name.trim() || !/^\S+@\S+\.\S+$/.test(f.email)) { setErr("Please enter your company, your name and a valid email."); return; }
    const body = `Company: ${f.company}\nContact: ${f.name}\nEmail: ${f.email}\nPhone: ${f.phone}\nCommanders needed: ${f.commanders}`;
    window.location.href = `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent("RAFEL registration: " + f.company)}&body=${encodeURIComponent(body)}`;
  };
  const inp = { width: "100%", padding: "12px 14px", border: `1.5px solid ${C.border}`, borderRadius: 10, fontSize: 14, fontFamily: "inherit", marginBottom: 12 };
  return (
    <div className="mk" style={{ background: C.bg, minHeight: "100vh", padding: "32px 16px" }}>
      <FontStyles /><style>{CSS}</style>
      <div style={{ maxWidth: 460, margin: "0 auto" }}>
        <a href="/" onClick={go("/")} style={{ color: C.textSub, fontSize: 13 }}>← Back to home</a>
        <form onSubmit={submit} className="mk-card" style={{ marginTop: 16 }}>
          <div className="mk-h2" style={{ fontSize: 26 }}>Register your company</div>
          <p style={{ color: C.textSub, fontSize: 14, marginBottom: 20, lineHeight: 1.6 }}>Tell us about your operation. We will contact you to set up your account and licences.</p>
          {err && <div role="alert" style={{ color: C.danger, fontSize: 13, marginBottom: 12 }}>{err}</div>}
          <input style={inp} placeholder="Company name" value={f.company} onChange={set("company")} />
          <input style={inp} placeholder="Your full name" value={f.name} onChange={set("name")} />
          <input style={inp} type="email" placeholder="Work email" value={f.email} onChange={set("email")} />
          <input style={inp} type="tel" placeholder="Phone (optional)" value={f.phone} onChange={set("phone")} />
          <input style={inp} type="number" min="1" placeholder="How many commanders? (optional)" value={f.commanders} onChange={set("commanders")} />
          <button type="submit" className="mk-btn mk-gold" style={{ width: "100%" }}>Send registration request</button>
          <p style={{ textAlign: "center", marginTop: 14, fontSize: 13, color: C.textSub }}>Or message us on <a style={{ color: C.goldDark, fontWeight: 700 }} href={`https://wa.me/${CONTACT_WHATSAPP}`}>WhatsApp</a>. Already registered? <a href="/login" onClick={go("/login")} style={{ color: C.goldDark, fontWeight: 700 }}>Sign in</a></p>
        </form>
      </div>
    </div>
  );
}