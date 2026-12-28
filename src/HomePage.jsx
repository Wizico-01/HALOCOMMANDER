import { useEffect, useRef, useState } from "react";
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
  Volume2,
  VolumeX,
  Play,
  Menu,
  X,
  CheckCircle2,
  Briefcase,
  ArrowRight,
  Mail,
} from "lucide-react";

// ── EDIT THESE ────────────────────────────────────────────────────────────────
export const CONTACT_EMAIL = "rafelglobal1@gmail.com";
export const CONTACT_WHATSAPP = "2348167631876"; // international format, no + or spaces
export const MONTHLY_PRICE_PER_COMMANDER = 3500; // e.g. 25000 (configurable placeholder; null shows "Configured at checkout")
export const CURRENCY_SYMBOL = "₦";
export const CORPORATE_ENQUIRY_PATH = "/contact-sales";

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


const STEPS = [
  ["1", "Register your company", "Tell us about your operation and team size."],
  ["2", "Add your commanders", "Accounts in minutes, temporary password each."],
  ["3", "Teams report live", "Reports, location and panic from any phone."],
  ["4", "Control room responds", "Monitor everything and act instantly."],
];

const SELF_SERVICE_POINTS = [
  "Register your organisation directly online",
  "Select the number of commander licences needed",
  "View your monthly subscription cost upfront",
  "Pay online to initiate subscription billing",
  "Administrator dashboard activates after payment confirmation",
  "Create commander accounts and assign licences",
];

const CORPORATE_POINTS = [
  "Submit a corporate procurement enquiry",
  "Receive a service breakdown and formal quotation",
  "Receive an invoice and bank transfer instructions",
  "Complete payment via bank transfer",
  "Submit verified organisation details",
  "RAFEL provisions your administrator account after verification",
  "Receive secure account activation instructions",
];

const INCLUDED = [
  "Control room dashboard",
  "Company administrators",
  "Panic alerts & alarm",
  "Live location sharing",
  "Commanders App",
  "Audit log & access controls",
];

const FAQ = [
  ["How does pricing work?", "Each commander requires one monthly licence. Select the number of licences your team needs and add more as your operation grows. Subscriptions renew monthly."],
  ["Do we pay for the control room or administrators?", "No. Control room access and company administrator accounts are included with your subscription."],
  ["What if a payment is late?", "A grace period keeps your commanders working. The panic button is never disabled for billing reasons."],
  ["Do commanders need to install anything?", "They open the app on their phone and add it to the home screen."],
  ["Can other companies see our data?", "No. Each company is isolated at the database level."],
];

const CSS = `
html{scroll-behavior:smooth}
.mk{font-family:'DM Sans',sans-serif;color:${C.text};background:#fff;overflow-x:clip}
.mk a{text-decoration:none}
.mk-wrap{max-width:1120px;margin:0 auto;padding:0 20px}
.mk-nav{position:sticky;top:0;z-index:50;background:${C.navy};box-shadow:0 2px 16px rgba(13,27,62,.25)}
.mk-nav .mk-wrap{display:flex;align-items:center;justify-content:space-between;height:68px;gap:16px}
.mk-links{display:flex;align-items:center;gap:22px}
.mk-links a{color:rgba(255,255,255,.78);font-size:13px;font-weight:600;white-space:nowrap;transition:color .18s}
.mk-links a:hover,.mk-links a:focus-visible{color:${C.goldLight};outline:none}
.mk-nav-actions{display:flex;align-items:center;gap:8px}
.mk-burger{display:none;align-items:center;justify-content:center;width:42px;height:42px;border-radius:10px;border:1.5px solid rgba(255,255,255,.22);background:rgba(255,255,255,.06);color:#fff;cursor:pointer}
.mk-burger:focus-visible{outline:2px solid ${C.gold};outline-offset:2px}
.mk-btn{display:inline-flex;align-items:center;justify-content:center;gap:8px;border:none;cursor:pointer;border-radius:12px;padding:13px 22px;font-size:14px;font-weight:700;font-family:inherit;transition:transform .16s,opacity .16s,background .16s}
.mk-btn:focus-visible{outline:2px solid ${C.gold};outline-offset:2px}
.mk-gold{background:linear-gradient(135deg,${C.gold},${C.goldDark});color:#fff;box-shadow:0 4px 16px rgba(240,165,0,.32)}
.mk-gold:hover{opacity:.96;transform:translateY(-1px)}
.mk-ghost{background:transparent;color:#fff;border:1.5px solid rgba(255,255,255,.35)}
.mk-ghost:hover{background:rgba(255,255,255,.08)}
.mk-ghost-dark{background:#fff;color:${C.navy};border:1.5px solid ${C.border}}
.mk-ghost-dark:hover{border-color:${C.navy}}
.mk-hero{background:radial-gradient(circle at 82% 8%,#1a2d55,${C.navy} 62%);color:#fff;padding:72px 0 84px}
.mk-hero h1{font-family:'Outfit';font-size:clamp(32px,5.2vw,52px);font-weight:900;line-height:1.08;letter-spacing:-1px}
.mk-hero p{font-size:clamp(16px,2vw,18px);line-height:1.65;color:rgba(255,255,255,.78);margin:18px 0 28px;max-width:560px}
.mk-hero{position:relative;overflow:hidden;background:${C.navy};color:#fff;padding:72px 0 84px}
.mk-hero-vid{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;z-index:0}
.mk-hero-overlay{position:absolute;inset:0;background:linear-gradient(90deg,rgba(13,27,62,.92) 0%,rgba(13,27,62,.68) 60%,rgba(13,27,62,.45) 100%);z-index:1}
.mk-hero .mk-wrap{position:relative;z-index:2}
.mk-sound-btn{position:absolute;right:20px;bottom:20px;z-index:3;display:inline-flex;align-items:center;gap:8px;padding:9px 14px;border-radius:999px;border:1.5px solid rgba(255,255,255,.32);background:rgba(13,27,62,.72);color:#fff;font-size:13px;font-weight:700;cursor:pointer;backdrop-filter:blur(6px)}
.mk-sound-btn:hover{border-color:${C.gold}}
.mk-split{display:grid;grid-template-columns:1.05fr .95fr;gap:44px;align-items:center}
.mk-rev .mk-media{order:-1}
.mk-cta{display:flex;gap:12px;flex-wrap:wrap;align-items:center}
.mk-sec{padding:76px 0}
.mk-alt{background:${C.bg}}
.mk-tag{color:${C.goldDark};font-weight:700;font-size:12px;letter-spacing:2px;text-transform:uppercase;margin-bottom:8px}
.mk-h2{font-family:'Outfit';font-size:clamp(26px,3.8vw,38px);font-weight:800;letter-spacing:-.5px;margin-bottom:10px;line-height:1.15}
.mk-sub{color:${C.textSub};font-size:16px;line-height:1.65;max-width:680px;margin-bottom:34px}
.mk-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(250px,1fr));gap:18px}
.mk-onboard-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:24px;align-items:stretch}
.mk-card{background:#fff;border:1.5px solid ${C.border};border-radius:16px;padding:24px;box-shadow:${C.shadow}}
.mk-card h3{font-family:'Outfit';font-size:18px;margin:10px 0 8px}
.mk-card p{color:${C.textSub};font-size:14px;line-height:1.65}
.mk-onboard-card{display:flex;flex-direction:column;justify-content:space-between;padding:28px;border-radius:20px}
.mk-num{width:38px;height:38px;border-radius:50%;background:${C.navy};color:${C.gold};display:flex;align-items:center;justify-content:center;font-weight:800;font-family:'Outfit'}
.mk-img{width:100%;border-radius:18px;box-shadow:${C.shadowMd};display:block;background:${C.navy}}
.mk-vid{position:relative;padding-top:56.25%;border-radius:16px;overflow:hidden;background:${C.navy};box-shadow:${C.shadowMd}}
.mk-vid>*{position:absolute;inset:0;width:100%;height:100%;border:0}
.mk-ph{display:flex;flex-direction:column;align-items:center;justify-content:center;color:rgba(255,255,255,.72);font-size:13px;gap:8px}
.mk-ck{list-style:none;padding:0;margin:0}
.mk-ck li{padding:6px 0;font-size:14px;color:${C.textSub};display:flex;align-items:flex-start;gap:8px}
.mk-ck li:before{content:"✓";color:${C.success};font-weight:800;flex-shrink:0}
.mk-price{background:${C.navy};color:#fff;border-radius:24px;padding:44px 32px;display:grid;grid-template-columns:1.25fr .75fr;gap:36px;align-items:center}
.mk-calc{margin-top:20px;background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.14);border-radius:16px;padding:18px}
.mk-faq{border-bottom:1px solid ${C.border};padding:18px 0}
.mk-faq-btn{width:100%;background:none;border:none;padding:0;display:flex;justify-content:space-between;align-items:center;gap:16px;text-align:left;font-size:16px;font-weight:700;color:${C.navy};cursor:pointer;font-family:inherit}
.mk-faq-btn:focus-visible{outline:2px solid ${C.gold};outline-offset:4px;border-radius:6px}
.mk-faq p{color:${C.textSub};font-size:14px;line-height:1.65;margin-top:10px}
.mk-foot{background:${C.navy};color:rgba(255,255,255,.65);padding:40px 0;font-size:13px}
.mk-foot a{color:rgba(255,255,255,.85)}
.mk-drawer-backdrop{position:fixed;inset:0;z-index:90;background:rgba(13,27,62,.58);opacity:0;pointer-events:none;transition:opacity .22s ease}
.mk-drawer-backdrop.open{opacity:1;pointer-events:auto}
.mk-drawer{position:fixed;top:0;right:0;bottom:0;z-index:100;width:min(340px,88vw);background:${C.navy};color:#fff;padding:20px;display:flex;flex-direction:column;gap:8px;overflow-y:auto;box-shadow:${C.shadowLg};transform:translateX(100%);transition:transform .24s cubic-bezier(.22,1,.36,1)}
.mk-drawer.open{transform:translateX(0)}
.mk-drawer a{color:rgba(255,255,255,.88);font-size:15px;font-weight:600;padding:12px 10px;border-radius:10px}
.mk-drawer a:hover,.mk-drawer a:focus-visible{background:rgba(255,255,255,.08);color:${C.goldLight};outline:none}
.mk-float-sales{position:fixed;right:20px;bottom:20px;z-index:60;display:inline-flex;align-items:center;gap:8px;padding:11px 16px;border-radius:999px;background:${C.navy};color:#fff;border:1.5px solid ${C.goldBorder};box-shadow:${C.shadowLg};font-size:13px;font-weight:700;cursor:pointer;opacity:0;transform:translateY(14px);pointer-events:none;transition:opacity .22s ease,transform .22s ease}
.mk-float-sales.visible{opacity:1;transform:translateY(0);pointer-events:auto}
@media(max-width:920px){.mk-links,.mk-nav-actions{display:none}.mk-burger{display:inline-flex}.mk-price{grid-template-columns:1fr;padding:32px 22px}}
@media(max-width:820px){.mk-split,.mk-onboard-grid{grid-template-columns:1fr;gap:24px}.mk-rev .mk-media{order:0}.mk-hero{padding:48px 0 56px}.mk-sec{padding:56px 0}.mk-float-sales{right:14px;bottom:14px;padding:10px 14px}}
`;

// ── Built-in illustrations (used until you add real photos) ──────────────────
const Svg = ({ children, h = 300 }) => (
  <svg className="mk-img" viewBox={`0 0 400 ${h}`} role="img" aria-hidden="true">
    {children}
  </svg>
);
const gold = C.gold;
const light = "#1a2d55";

function DashArt() {
  return (
    <Svg h={252}>
      <rect width="400" height="252" fill={C.navy} />
      <rect x="16" y="12" width="120" height="8" rx="4" fill={gold} opacity=".9" />
      <rect x="316" y="12" width="68" height="8" rx="4" fill="#38a169" />
      {[0, 1, 2, 3].map((i) => (
        <g key={i}>
          <rect x={16 + i * 94} y="30" width="86" height="54" rx="8" fill={light} />
          <rect x={28 + i * 94} y="42" width="32" height="7" rx="3.5" fill={gold} />
          <rect x={28 + i * 94} y="58" width="52" height="14" rx="4" fill="#fff" opacity=".88" />
        </g>
      ))}
      {[0, 1, 2, 3, 4].map((i) => (
        <g key={i}>
          <rect x="16" y={96 + i * 29} width="368" height="23" rx="6" fill={light} />
          <rect x="28" y={104 + i * 29} width="108" height="7" rx="3.5" fill="#fff" opacity=".72" />
          <rect x="152" y={104 + i * 29} width="64" height="7" rx="3.5" fill="#fff" opacity=".35" />
          <rect x="316" y={102 + i * 29} width="56" height="10" rx="5" fill={i === 1 ? "#e53e3e" : i % 2 ? "#38a169" : gold} />
        </g>
      ))}
    </Svg>
  );
}

function PhoneArt() {
  return (
    <Svg>
      <rect width="400" height="300" fill={C.bg} />
      <rect x="130" y="12" width="140" height="276" rx="22" fill={C.navy} />
      <rect x="140" y="30" width="120" height="240" rx="12" fill="#fff" />
      <rect x="140" y="30" width="120" height="28" rx="12" fill={C.navy} />
      <rect x="150" y="68" width="100" height="40" rx="8" fill={C.goldBg} stroke={gold} />
      <rect x="150" y="116" width="100" height="22" rx="6" fill="#fde8e8" />
      <rect x="150" y="144" width="100" height="22" rx="6" fill="#e6f4ec" />
      <rect x="150" y="176" width="100" height="26" rx="8" fill="#e53e3e" />
      <circle cx="200" cy="236" r="18" fill="#e53e3e" />
      <circle cx="200" cy="236" r="6" fill="#fff" />
    </Svg>
  );
}

function MapArt() {
  return (
    <Svg>
      <rect width="400" height="300" fill="#e9eef7" />
      {[60, 120, 180, 240].map((y) => (
        <line key={y} x1="0" x2="400" y1={y} y2={y} stroke="#d5deee" />
      ))}
      {[80, 160, 240, 320].map((x) => (
        <line key={x} y1="0" y2="300" x1={x} x2={x} stroke="#d5deee" />
      ))}
      <path d="M40 250 C120 220 140 120 220 140 S330 60 360 40" stroke={C.navy} strokeWidth="5" fill="none" strokeDasharray="10 8" />
      <circle cx="40" cy="250" r="9" fill="#38a169" />
      <circle cx="360" cy="40" r="9" fill="#e53e3e" />
      <circle cx="220" cy="140" r="14" fill={gold} stroke="#fff" strokeWidth="3" />
    </Svg>
  );
}

function Photo({ src, art, alt }) {
  return src ? <img className="mk-img" src={src} alt={alt} loading="lazy" /> : art;
}

function Video({ title, url }) {
  const yt = /(?:youtu\.be\/|v=)([\w-]{11})/.exec(url || "");
  return (
    <div>
      <div className="mk-vid">
        {!url ? (
          <div className="mk-ph">
            <Play size={38} strokeWidth={1.8} />
            Video coming soon
          </div>
        ) : yt ? (
          <iframe src={`https://www.youtube.com/embed/${yt[1]}`} title={title} allowFullScreen loading="lazy" />
        ) : (
          <video src={url} controls preload="metadata" />
        )}
      </div>
      <div style={{ fontWeight: 700, marginTop: 10, fontSize: 15 }}>{title}</div>
    </div>
  );
}

const go = (p, onAfter) => (e) => {
  e.preventDefault();
  if (onAfter) onAfter();
  window.scrollTo(0, 0);
  navigate(p);
};

const Row = ({ rev, tag, title, text, pts, media }) => (
  <div className={`mk-split ${rev ? "mk-rev" : ""}`} style={{ marginBottom: 64 }}>
    <div>
      <div className="mk-tag">{tag}</div>
      <div className="mk-h2">{title}</div>
      <p className="mk-sub" style={{ marginBottom: 14 }}>{text}</p>
      <ul className="mk-ck">
        {pts.map((p) => (
          <li key={p}>{p}</li>
        ))}
      </ul>
    </div>
    <div className="mk-media">{media}</div>
  </div>
);

const NAV_ITEMS = [
  { label: "Home", href: "#top" },
  { label: "Solutions", href: "#onboarding" },
  { label: "Features", href: "#features" },
  { label: "How It Works", href: "#how-it-works" },
  { label: "Pricing", href: "#pricing" },
  { label: "Contact Sales", href: CORPORATE_ENQUIRY_PATH, route: true },
];

export default function HomePage() {
  const [openFaq, setOpenFaq] = useState(0);
  const [menuOpen, setMenuOpen] = useState(false);
  const [showFloatingSales, setShowFloatingSales] = useState(false);
  const [licences, setLicences] = useState(5);
  const burgerRef = useRef(null);
  const closeBtnRef = useRef(null);
  const heroVideoRef = useRef(null);
  const [heroMuted, setHeroMuted] = useState(true);

const toggleHeroSound = () => {
  const vid = heroVideoRef.current;
  if (!vid) return;
  const nextMuted = !heroMuted;
  vid.muted = nextMuted;
  if (!nextMuted) vid.play().catch(() => {});
  setHeroMuted(nextMuted);
};

  useEffect(() => {
    const onScroll = () => setShowFloatingSales(window.scrollY > 420);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!menuOpen) return;
    closeBtnRef.current?.focus();
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (e) => {
      if (e.key === "Escape") {
        setMenuOpen(false);
        burgerRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [menuOpen]);

  const closeMenu = () => setMenuOpen(false);
  const safeLicences = Math.max(1, Number(licences) || 1);
  const estimatedMonthly =
    typeof MONTHLY_PRICE_PER_COMMANDER === "number"
      ? `${CURRENCY_SYMBOL}${(safeLicences * MONTHLY_PRICE_PER_COMMANDER).toLocaleString()}/month`
      : "Configured at checkout";

  return (
    <div className="mk" id="top">
      <FontStyles />
      <style>{CSS}</style>

      {/* Navigation */}
      <header className="mk-nav">
        <div className="mk-wrap">
          <a href="/" onClick={go("/")} style={{ display: "flex", alignItems: "center" }} aria-label="RAFEL Global Home">
            <RafelLogo height={36} />
          </a>

          <nav className="mk-links" aria-label="Primary navigation">
            {NAV_ITEMS.map((item) =>
              item.route ? (
                <a key={item.label} href={item.href} onClick={go(item.href)}>
                  {item.label}
                </a>
              ) : (
                <a key={item.label} href={item.href}>
                  {item.label}
                </a>
              ),
            )}
          </nav>

          <div className="mk-nav-actions">
            <a href="/login" className="mk-btn mk-ghost" style={{ padding: "9px 16px", fontSize: 13 }} onClick={go("/login")}>
              Login
            </a>
            <a href="/register" className="mk-btn mk-gold" style={{ padding: "9px 16px", fontSize: 13 }} onClick={go("/register")}>
              Get Started
            </a>
          </div>

          <button
            ref={burgerRef}
            type="button"
            className="mk-burger"
            aria-label="Open navigation menu"
            aria-expanded={menuOpen}
            aria-controls="mobile-nav-drawer"
            onClick={() => setMenuOpen(true)}
          >
            <Menu size={22} strokeWidth={2.2} />
          </button>
        </div>
      </header>

      {/* Mobile Navigation Drawer */}
      <div
        className={`mk-drawer-backdrop ${menuOpen ? "open" : ""}`}
        aria-hidden={!menuOpen}
        onClick={() => {
          closeMenu();
          burgerRef.current?.focus();
        }}
      />
      <aside
        id="mobile-nav-drawer"
        className={`mk-drawer ${menuOpen ? "open" : ""}`}
        role="dialog"
        aria-modal="true"
        aria-label="Mobile navigation"
        aria-hidden={!menuOpen}
      >
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 12 }}>
          <RafelLogo height={32} />
          <button
            ref={closeBtnRef}
            type="button"
            aria-label="Close navigation menu"
            onClick={() => {
              closeMenu();
              burgerRef.current?.focus();
            }}
            style={{
              width: 38,
              height: 38,
              borderRadius: 10,
              border: "1px solid rgba(255,255,255,.2)",
              background: "rgba(255,255,255,.08)",
              color: "#fff",
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              cursor: "pointer",
            }}
          >
            <X size={20} />
          </button>
        </div>

        {NAV_ITEMS.map((item) =>
          item.route ? (
            <a key={item.label} href={item.href} onClick={go(item.href, closeMenu)}>
              {item.label}
            </a>
          ) : (
            <a key={item.label} href={item.href} onClick={closeMenu}>
              {item.label}
            </a>
          ),
        )}

        <div style={{ marginTop: "auto", paddingTop: 18, display: "flex", flexDirection: "column", gap: 10 }}>
          <a href="/register" className="mk-btn mk-gold" onClick={go("/register", closeMenu)}>
            Get Started
          </a>
          <a href="/login" className="mk-btn mk-ghost" onClick={go("/login", closeMenu)}>
            Login
          </a>
        </div>
      </aside>

      {/* Hero Section */}
      <section className="mk-hero">
        <video
          ref={heroVideoRef}
          className="mk-hero-vid"
          src="/videos/hero.mp4"
          autoPlay
          loop
          muted={heroMuted}
          playsInline
          preload="auto"
        />
        <div className="mk-hero-overlay" aria-hidden="true" />

        <div className="mk-wrap">
          <div style={{ maxWidth: 680 }}>
            <h1>Connecting Field Operations to Command Centers.</h1>
            <p>
              RAFEL is a centralised platform for managing field reports, monitoring operations and keeping commanders and control rooms connected in real time.
            </p>
            <div className="mk-cta">
              <a href="/register" className="mk-btn mk-gold" onClick={go("/register")}>
                Get Started
              </a>
              <a href="/login" className="mk-btn mk-ghost" onClick={go("/login")}>
                Login
              </a>
            </div>
          </div>
        </div>

        <button
          type="button"
          className="mk-sound-btn"
          onClick={toggleHeroSound}
          aria-label={heroMuted ? "Unmute background video" : "Mute background video"}
        >
          {heroMuted ? <VolumeX size={16} /> : <Volume2 size={16} />}
          {heroMuted ? "Unmute" : "Mute"}
        </button>
      </section>

      {/* Services */}
      <section className="mk-sec" id="services">
        <div className="mk-wrap">
          <h2 className="mk-h2">Built for every kind of secure movement</h2>
          <p className="mk-sub">
            Whoever you move and wherever you move them, RAFEL gives your team and your control room one shared picture.
          </p>
          <div className="mk-grid">
            {SERVICES.map(([Icon, t, d]) => (
              <div className="mk-card" key={t}>
                <Icon size={28} color={C.navy} strokeWidth={1.9} />
                <h3>{t}</h3>
                <p>{d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Features & Live Walkthroughs */}
      <section className="mk-sec mk-alt" id="features">
        <div className="mk-wrap">
          <Row
            tag="FOR COMMANDERS"
            title="Reporting that takes seconds"
            text="Commanders log each movement with a tap while keeping their eyes on the job. The movement log builds itself."
            pts={["Departure and arrival timestamped automatically", "Works from any phone", "Full task history for every commander"]}
            media={<Photo src={MEDIA.photos.commander} art={<PhoneArt />} alt="Commander app" />}
          />
          <Row
            rev
            tag="LIVE LOCATION"
            title="See every team on the map"
            text="One tap shares a commander's position with the control room, who can open it straight in maps."
            pts={["Position updates in real time", "Control room sees who is sharing", "Stop sharing at any time"]}
            media={<Photo src={MEDIA.photos.escort} art={<MapArt />} alt="Live location map" />}
          />
          <Row
            tag="FOR THE CONTROL ROOM"
            title="An emergency never goes unseen"
            text="Every task, location and alert in one live dashboard. A panic alert triggers a loud alarm and shows who needs help."
            pts={["Instant alarm for panic alerts", "Search and filter every operation", "Responded alerts are recorded"]}
            media={<Photo src={MEDIA.photos.control} art={<DashArt />} alt="Control room dashboard" />}
          />
          <div className="mk-grid">
            {FEATURES.map(([Icon, t, d]) => (
              <div className="mk-card" key={t}>
                <Icon size={24} color={C.goldDark} strokeWidth={1.9} />
                <h3>{t}</h3>
                <p>{d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Video */}
      <section className="mk-sec" id="video">
        <div className="mk-wrap">
          <div className="mk-h2">See it in action</div>
          <div className="mk-sub">Short walkthroughs of the commander app and the control room.</div>
          <div className="mk-grid" style={{ gridTemplateColumns: "repeat(auto-fit,minmax(300px,1fr))" }}>
            {MEDIA.videos.map((v) => (
              <Video key={v.title} {...v} />
            ))}
          </div>
        </div>
      </section>

      {/* Roles */}
      <section className="mk-sec mk-alt" id="roles">
        <div className="mk-wrap">
          <div className="mk-h2">One platform, three roles</div>
          <div className="mk-sub">Everyone gets exactly the screen they need.</div>
          <div className="mk-grid">
            {ROLES.map(([t, Icon, pts]) => (
              <div className="mk-card" key={t}>
                <Icon size={28} color={C.navy} strokeWidth={1.9} />
                <h3>{t}</h3>
                <ul className="mk-ck">
                  {pts.map((p) => (
                    <li key={p}>{p}</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </section>


      {/* How It Works */}
      <section className="mk-sec mk-alt" id="how-it-works">
        <div className="mk-wrap">
          <div className="mk-h2">Up and running in four steps</div>
          <div className="mk-sub">No hardware and no long setup. Your commanders only need a phone.</div>
          <div className="mk-grid">
            {STEPS.map(([n, t, d]) => (
              <div className="mk-card" key={n}>
                <div className="mk-num">{n}</div>
                <h3>{t}</h3>
                <p>{d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Onboarding Model */}
      <section className="mk-sec mk-alt" id="onboarding">
        <div className="mk-wrap">
          <h2 className="mk-h2">Choose how to get started</h2>
          <p className="mk-sub">
            Activate your organisation immediately with self-service monthly licensing, or follow corporate procurement with invoicing.
          </p>
          <div className="mk-onboard-grid">
            <div className="mk-card mk-onboard-card" style={{ borderColor: C.goldBorder }}>
              <div>
                <div style={{ display: "inline-flex", alignItems: "center", gap: 8, padding: "5px 12px", borderRadius: 999, background: C.goldBg, color: C.goldDark, fontSize: 12, fontWeight: 700 }}>
                  <CheckCircle2 size={15} /> Admin Self-service
                </div>
                <h3>Instant activation</h3>
                <p style={{ marginBottom: 16 }}>
                  For Admins ready to register and launch online
                </p>
                <ul className="mk-ck">
                  {SELF_SERVICE_POINTS.map((pt) => (
                    <li key={pt}>{pt}</li>
                  ))}
                </ul>
              </div>
              <div style={{ marginTop: 24 }}>
                <a href="/register" className="mk-btn mk-gold" style={{ width: "100%" }} onClick={go("/register")}>
                  Start Self-Service Setup <ArrowRight size={16} />
                </a>
              </div>
            </div>

            <div className="mk-card mk-onboard-card">
              <div>
                <div style={{ display: "inline-flex", alignItems: "center", gap: 8, padding: "5px 12px", borderRadius: 999, background: C.bg, color: C.navy, fontSize: 12, fontWeight: 700 }}>
                  <Briefcase size={15} /> Corporate Set-up                
                  </div>
                <h3>Invoice &amp; bank transfer</h3>
                <p style={{ marginBottom: 16 }}>
                  For organisations requiring formal quotations, purchase workflows and verified transfer onboarding.
                </p>
                <ul className="mk-ck">
                  {CORPORATE_POINTS.map((pt) => (
                    <li key={pt}>{pt}</li>
                  ))}
                </ul>
              </div>
              <div style={{ marginTop: 24 }}>
                <a href={CORPORATE_ENQUIRY_PATH} className="mk-btn mk-ghost-dark" style={{ width: "100%" }} onClick={go(CORPORATE_ENQUIRY_PATH)}>
                  Request Corporate Pricing
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Pricing (Monthly Subscriptions Only) */}
      <section className="mk-sec" id="pricing">
        <div className="mk-wrap">
          <div className="mk-price">
            <div>
              <div style={{ color: gold, fontWeight: 700, letterSpacing: 2, fontSize: 12, marginBottom: 12 }}>
                MONTHLY SUBSCRIPTION PRICING
              </div>
              <h2 className="mk-h2" style={{ color: "#fff" }}>
                Pay only for the commanders you use
              </h2>
              <p style={{ color: "rgba(255,255,255,.78)", lineHeight: 1.65, marginBottom: 18 }}>
                Each commander requires one licence, billed monthly. Select your required number of licences and add more as your operation grows.
              </p>

              <div style={{ display: "flex", alignItems: "baseline", gap: 8, margin: "4px 0 6px" }}>
  <span style={{ fontFamily: "'Outfit'", fontSize: "clamp(34px,4.5vw,44px)", fontWeight: 900, color: "#fff", lineHeight: 1 }}>
    {CURRENCY_SYMBOL}
    {MONTHLY_PRICE_PER_COMMANDER.toLocaleString()}
  </span>
  <span style={{ color: "rgba(255,255,255,.75)", fontSize: 15, fontWeight: 600 }}>
    per licence / billed monthly
  </span>
</div>

              <div className="mk-calc">
                <label htmlFor="licence-count" style={{ display: "block", fontSize: 12, fontWeight: 700, color: C.goldLight, marginBottom: 8 }}>
                  Commander licences needed (monthly)
                </label>
                <div style={{ display: "flex", gap: 12, alignItems: "center", flexWrap: "wrap" }}>
                  <input
                    id="licence-count"
                    type="number"
                    min="1"
                    value={safeLicences}
                    onChange={(e) => setLicences(Math.max(1, parseInt(e.target.value, 10) || 1))}
                    style={{
                      width: 110,
                      padding: "10px 12px",
                      borderRadius: 10,
                      border: "1px solid rgba(255,255,255,.22)",
                      background: "rgba(255,255,255,.08)",
                      color: "#fff",
                      fontSize: 15,
                      fontWeight: 700,
                    }}
                  />
                  <div style={{ fontSize: 14, color: "rgba(255,255,255,.85)" }}>
                    Estimated monthly total: <strong style={{ color: "#fff" }}>{estimatedMonthly}</strong>
                  </div>
                </div>
              </div>

              <div className="mk-cta" style={{ marginTop: 22 }}>
                <a
                  href={`/register?licences=${safeLicences}`}
                  className="mk-btn mk-gold"
                  onClick={go(`/register?licences=${safeLicences}`)}
                >
                  Subscribe Online
                </a>
                <a
                  href={CORPORATE_ENQUIRY_PATH}
                  className="mk-btn mk-ghost"
                  onClick={go(CORPORATE_ENQUIRY_PATH)}
                >
                  Request Corporate Pricing
                </a>
              </div>
            </div>

            <div>
              <div style={{ fontSize: 12, fontWeight: 700, letterSpacing: 1.4, color: "rgba(255,255,255,.65)", marginBottom: 12 }}>
                INCLUDED WITH EVERY SUBSCRIPTION
              </div>
              <ul className="mk-ck">
                {INCLUDED.map((x) => (
                  <li key={x} style={{ color: "#fff", fontSize: 15 }}>
                    {x}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section className="mk-sec mk-alt" id="faq">
        <div className="mk-wrap" style={{ maxWidth: 780 }}>
          <h2 className="mk-h2">Questions, answered</h2>
          <div style={{ marginTop: 24 }}>
            {FAQ.map(([q, a], i) => {
              const isOpen = openFaq === i;
              return (
                <div className="mk-faq" key={q}>
                  <button
                    type="button"
                    className="mk-faq-btn"
                    aria-expanded={isOpen}
                    onClick={() => setOpenFaq(isOpen ? -1 : i)}
                  >
                    <span>{q}</span>
                    <span style={{ color: gold, fontSize: 20, lineHeight: 1 }}>{isOpen ? "−" : "+"}</span>
                  </button>
                  {isOpen && <p>{a}</p>}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Closing CTA */}
      <section className="mk-sec">
        <div className="mk-wrap" style={{ textAlign: "center" }}>
          <h2 className="mk-h2">Ready to see your whole operation live?</h2>
          <p className="mk-sub" style={{ margin: "0 auto 28px" }}>
            Start online with self-service monthly licensing or request a corporate quotation for your team.
          </p>
          <div className="mk-cta" style={{ justifyContent: "center" }}>
            <a href="/register" className="mk-btn mk-gold" onClick={go("/register")}>
              Get Started
            </a>
            <a href={CORPORATE_ENQUIRY_PATH} className="mk-btn mk-ghost-dark" onClick={go(CORPORATE_ENQUIRY_PATH)}>
              Contact Sales
            </a>
            <a href="/login" className="mk-btn mk-ghost-dark" onClick={go("/login")}>
              Login
            </a>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="mk-foot">
        <div className="mk-wrap" style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: 14 }}>
          <span>© {new Date().getFullYear()} Rafel Global. All rights reserved.</span>
          <span>
            <a href="#onboarding">Solutions</a> · <a href="#features">Features</a> · <a href="#pricing">Pricing</a> ·{" "}
            <a href="/register" onClick={go("/register")}>Get Started</a> ·{" "}
            <a href={CORPORATE_ENQUIRY_PATH} onClick={go(CORPORATE_ENQUIRY_PATH)}>Contact Sales</a> ·{" "}
            <a href="/login" onClick={go("/login")}>Login</a> ·{" "}
            <a href={`mailto:${CONTACT_EMAIL}`}>Email</a>
          </span>
        </div>
      </footer>

      {/* Scroll-triggered Contact Sales button */}
      <a
        href={CORPORATE_ENQUIRY_PATH}
        onClick={go(CORPORATE_ENQUIRY_PATH)}
        className={`mk-float-sales ${showFloatingSales ? "visible" : ""}`}
        aria-label="Contact Sales for corporate pricing"
      >
        <Mail size={15} color={C.gold} />
        Contact Sales
      </a>
    </div>
  );
}