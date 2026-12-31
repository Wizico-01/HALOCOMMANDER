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
export const PLATFORM_FEE_MONTHLY = 61500;
export const MONTHLY_PRICE_PER_COMMANDER = 3500;
export const CURRENCY_SYMBOL = "₦";
export const CORPORATE_ENQUIRY_PATH = "/contact-sales";
export const FREE_TRIAL_PATH = "/request-trial";

// Add your real media here. Leave "" to show the built-in illustration / placeholder.
export const MEDIA = {
  photos: { escort: "", control: "", commander: "" },
  videos: [
    { title: "Platform overview", url: "" },
    { title: "Panic alert in action", url: "" },
  ],
};

const BILLING_CYCLES = [
  { id: "monthly", label: "Monthly", discount: "No discount", note: "Billed monthly" },
  { id: "quarterly", label: "Quarterly", discount: "5% off", note: "Paid upfront (3 months)" },
  { id: "annually", label: "Annually", discount: "10% off", note: "Paid upfront (12 months)" },
];

const PACKAGES = [
  {
    id: "essential",
    name: "RAFEL Essential",
    licences: 10,
    licenceLabel: "10 Commander Licences",
    prices: { monthly: 96500, quarterly: 275025, annually: 1042200 },
  },
  {
    id: "standard",
    name: "RAFEL Standard",
    licences: 20,
    licenceLabel: "20 Commander Licences",
    prices: { monthly: 131500, quarterly: 374775, annually: 1420200 },
  },
  {
    id: "advanced",
    name: "RAFEL Advanced",
    licences: 50,
    licenceLabel: "50 Commander Licences",
    prices: { monthly: 236500, quarterly: 674025, annually: 2554200 },
  },
  {
    id: "premium",
    name: "RAFEL Premium",
    licences: 100,
    licenceLabel: "100 Commander Licences",
    prices: { monthly: 411500, quarterly: 1172775, annually: 4444200 },
  },
  {
    id: "custom",
    name: "RAFEL Custom",
    licences: null,
    licenceLabel: "Above 100 Commander Licences",
    isCustom: true,
  },
];

// Identical across every package.
const PACKAGE_FEATURES = [
  { id: "commander_app", label: "Commander reporting application" },
  { id: "control_room", label: "Centralized control room dashboard" },
  { id: "arrival_departure", label: "Arrival and departure reporting" },
  { id: "panic_alerts", label: "Panic button and emergency alerts" },
  { id: "report_filtering", label: "Report filtering and search" },
  { id: "report_history", label: "Operational report history" },
  { id: "multi_control_room", label: "Multiple regional control room accounts" },
  { id: "licence_lifecycle", label: "Commander licence management & deactivation" },
  { id: "audit_logs", label: "Audit logs" },
  { id: "org_admin", label: "Organization administrator dashboard" },
  { id: "subscription_mgmt", label: "Subscription management" },
  { id: "payment_invoices", label: "Payment history and downloadable invoices" },
  { id: "priority_support", label: "Priority customer support" },
  { id: "assisted_onboarding", label: "Assisted onboarding" },
  { id: "training", label: "Commander and control room training" },
];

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
  [Users, "You control every account", "Administrators create regional control rooms, assign licences, and permanently expire departing commander seats."],
  [Lock, "Company-level isolation", "Your data is separated from every other company at the database."],
];

const ROLES = [
  ["Commanders", Smartphone, ["Log departures and arrivals", "Share live location", "Raise a panic alert", "Browse their task history"]],
  ["Control room", Monitor, ["Regional live view of operations", "Instant panic alarm", "Search and filter tasks", "Included per state/region"]],
  ["Company admins", UserCheck, ["Create regional control room accounts", "View all regions & assign licences", "Permanently expire departing seats", "Manage billing & invoices"]],
];

const STEPS = [
  ["1", "Request a free trial", "Tell us about your operation and expected commander licences."],
  ["2", "Set up control rooms & commanders", "Create regional desks and assign licences by state or region."],
  ["3", "Teams report live", "Reports, location and panic from any phone."],
  ["4", "Control room responds", "Monitor everything and act instantly."],
];

const SELF_SERVICE_POINTS = [
  "Request a 7-day free trial with no upfront charge",
  "Choose the package matching your commander licence capacity",
  "Pay monthly, quarterly (5% off) or annually (10% off)",
  "Administrator dashboard activates after payment verification",
  "Create regional control rooms and assign commander licences",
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

const FAQ = [
  [
    "How does pricing work?",
    "Every package includes the full RAFEL platform, onboarding, and support. Pricing is ₦61,500/month platform fee + ₦3,500 per commander licence, with 5% off quarterly and 10% off annual upfront billing.",
  ],
  [
    "Do all packages get the same features?",
    "Yes. There are no feature restrictions by package tier. The only difference between Essential, Standard, Advanced, Premium, and Custom is the number of commander licences included.",
  ],
  [
    "Who assigns commander licences and manages control rooms?",
    "The company administrator creates regional control room logins by state or region, maintains visibility across all control rooms, and assigns commander licences. Control rooms handle live monitoring for their assigned area.",
  ],
  [
    "Can a departing commander's licence be reassigned?",
    "No. When a commander leaves, the administrator permanently deactivates and expires that licence while preserving historical reports. A new ₦3,500 licence is purchased for a replacement commander.",
  ],
  [
    "How does the 7-day free trial work?",
    "Submit a free trial request with no payment required. Your 7-day trial begins on the approved activation date, not when the form is submitted, and you are never automatically charged when it ends.",
  ],
  [
    "What if a payment is late?",
    "A 7-day renewal grace period keeps your commanders working while reminders are sent. Emergency panic reporting is never disabled for billing reasons.",
  ],
  [
    "Can other companies see our data?",
    "No. Each company is isolated at the database level.",
  ],
];

const CSS = `
html{scroll-behavior:smooth}
.mk{font-family:'DM Sans',sans-serif;color:${C.text};background:#fff;overflow-x:clip}
.mk a{text-decoration:none}
.mk-wrap{max-width:1180px;margin:0 auto;padding:0 20px}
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
.mk-hero{position:relative;overflow:hidden;background:${C.navy};color:#fff;padding:72px 0 84px}
.mk-hero h1{font-family:'Outfit';font-size:clamp(32px,5.2vw,52px);font-weight:900;line-height:1.08;letter-spacing:-1px}
.mk-hero p{font-size:clamp(16px,2vw,18px);line-height:1.65;color:rgba(255,255,255,.78);margin:18px 0 28px;max-width:560px}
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
.mk-sub{color:${C.textSub};font-size:16px;line-height:1.65;max-width:720px;margin-bottom:30px}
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
.mk-cycle-bar{display:inline-flex;flex-wrap:wrap;gap:6px;padding:6px;border:1.5px solid ${C.border};background:${C.bg};border-radius:12px;margin-bottom:26px}
.mk-cycle-btn{border:none;background:transparent;color:${C.navy};padding:9px 14px;border-radius:8px;font-size:13px;font-weight:700;cursor:pointer;display:inline-flex;align-items:center;gap:6px;font-family:inherit}
.mk-cycle-btn.active{background:${C.navy};color:#fff}
.mk-cycle-sub{font-size:11px;font-weight:700;color:${C.goldDark}}
.mk-cycle-btn.active .mk-cycle-sub{color:${C.goldLight}}
.mk-pkg-grid{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:14px;align-items:stretch}
.mk-pkg{display:flex;flex-direction:column;border:1.5px solid ${C.border};border-radius:14px;background:#fff;padding:18px;box-shadow:${C.shadow}}
.mk-pkg-head{border-bottom:1px solid ${C.border};padding-bottom:14px;margin-bottom:12px}
.mk-pkg-name{font-family:'Outfit';font-size:17px;font-weight:800;color:${C.navy};margin:0}
.mk-pkg-lic{font-size:12px;font-weight:700;color:${C.goldDark};margin-top:4px}
.mk-pkg-price{font-family:'Outfit';font-size:24px;font-weight:900;color:${C.navy};margin-top:10px;line-height:1.1}
.mk-pkg-note{font-size:11px;color:${C.textSub};margin-top:4px}
.mk-pkg-feats{list-style:none;padding:0;margin:0;flex:1;display:flex;flex-direction:column;gap:7px}
.mk-pkg-feats li{display:flex;align-items:flex-start;gap:7px;font-size:12px;line-height:1.35;color:${C.textSub}}
.mk-cmp-wrap{margin-top:48px}
.mk-cmp-desktop{overflow-x:auto;border:1.5px solid ${C.border};border-radius:14px;background:#fff}
.mk-cmp-table{width:100%;border-collapse:collapse;font-size:13px;text-align:left}
.mk-cmp-table thead{background:${C.navy};color:#fff}
.mk-cmp-table th{padding:12px 10px;font-weight:700;vertical-align:bottom}
.mk-cmp-table td{padding:11px 10px;border-top:1px solid ${C.border}}
.mk-cmp-table tbody tr:nth-child(even){background:${C.bg}}
.mk-cmp-mobile{display:none;flex-direction:column;gap:10px}
.mk-cmp-item{border:1.5px solid ${C.border};border-radius:12px;background:#fff;padding:12px 14px}
.mk-cmp-item summary{cursor:pointer;list-style:none;font-size:13px;font-weight:700;color:${C.navy};display:flex;align-items:center;justify-content:space-between;gap:8px}
.mk-cmp-item ul{list-style:none;margin:10px 0 0;padding:10px 0 0;border-top:1px solid ${C.border};display:flex;flex-direction:column;gap:5px;font-size:12px;color:${C.textSub}}
.mk-cmp-item li{display:flex;justify-content:space-between}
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
@media(max-width:1120px){.mk-pkg-grid{grid-template-columns:repeat(3,minmax(0,1fr))}}
@media(max-width:920px){.mk-links,.mk-nav-actions{display:none}.mk-burger{display:inline-flex}.mk-pkg-grid{grid-template-columns:repeat(2,minmax(0,1fr))}}
@media(max-width:820px){.mk-split,.mk-onboard-grid{grid-template-columns:1fr;gap:24px}.mk-rev .mk-media{order:0}.mk-hero{padding:48px 0 56px}.mk-sec{padding:56px 0}.mk-cmp-desktop{display:none}.mk-cmp-mobile{display:flex}.mk-float-sales{right:14px;bottom:14px;padding:10px 14px}}
@media(max-width:560px){.mk-pkg-grid{grid-template-columns:1fr}}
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
  const [billingCycle, setBillingCycle] = useState("monthly");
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
  const activeCycleMeta = BILLING_CYCLES.find((c) => c.id === billingCycle) || BILLING_CYCLES[0];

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
            <a href={FREE_TRIAL_PATH} className="mk-btn mk-gold" style={{ padding: "9px 16px", fontSize: 13 }} onClick={go(FREE_TRIAL_PATH)}>
              Request Free Trial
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
          <a href={FREE_TRIAL_PATH} className="mk-btn mk-gold" onClick={go(FREE_TRIAL_PATH, closeMenu)}>
            Request Free Trial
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
              <a href={FREE_TRIAL_PATH} className="mk-btn mk-gold" onClick={go(FREE_TRIAL_PATH)}>
                Request Free Trial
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
      <section className="mk-sec" id="how-it-works">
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
            Start with a 7-day free trial or online subscription, or follow corporate procurement with formal invoicing.
          </p>
          <div className="mk-onboard-grid">
            <div className="mk-card mk-onboard-card" style={{ borderColor: C.goldBorder }}>
              <div>
                <div style={{ display: "inline-flex", alignItems: "center", gap: 8, padding: "5px 12px", borderRadius: 999, background: C.goldBg, color: C.goldDark, fontSize: 12, fontWeight: 700 }}>
                  <CheckCircle2 size={15} /> Admin Self-service
                </div>
                <h3>7-day free trial &amp; activation</h3>
                <p style={{ marginBottom: 16 }}>
                  For organizations ready to evaluate RAFEL before choosing a billing cycle.
                </p>
                <ul className="mk-ck">
                  {SELF_SERVICE_POINTS.map((pt) => (
                    <li key={pt}>{pt}</li>
                  ))}
                </ul>
              </div>
              <div style={{ marginTop: 24 }}>
                <a href={FREE_TRIAL_PATH} className="mk-btn mk-gold" style={{ width: "100%" }} onClick={go(FREE_TRIAL_PATH)}>
                  Request Free Trial <ArrowRight size={16} />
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

      {/* Pricing: 5 Equal-Capability Packages + Feature Comparison Matrix */}
      <section className="mk-sec" id="pricing">
        <div className="mk-wrap">
          <div className="mk-tag">SUBSCRIPTION PACKAGES</div>
          <h2 className="mk-h2">One full platform. Five capacity options.</h2>
          <p className="mk-sub">
            Every RAFEL subscription includes full platform access, priority customer support, assisted onboarding and all operational reporting capabilities. Choose your package based on the number of commander licences your organization requires.
            <br />
            <span style={{ fontSize: 13 }}>
              Formula: {CURRENCY_SYMBOL}{PLATFORM_FEE_MONTHLY.toLocaleString()} monthly platform fee + {CURRENCY_SYMBOL}{MONTHLY_PRICE_PER_COMMANDER.toLocaleString()} per commander licence.
            </span>
          </p>

          {/* Billing Cycle Selector */}
          <div className="mk-cycle-bar" role="tablist" aria-label="Billing cycle">
            {BILLING_CYCLES.map((cycle) => {
              const active = billingCycle === cycle.id;
              return (
                <button
                  key={cycle.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setBillingCycle(cycle.id)}
                  className={`mk-cycle-btn ${active ? "active" : ""}`}
                >
                  <span>{cycle.label}</span>
                  {cycle.id !== "monthly" && <span className="mk-cycle-sub">{cycle.discount}</span>}
                </button>
              );
            })}
          </div>

          {/* 5 Package Cards */}
          <div className="mk-pkg-grid">
            {PACKAGES.map((pkg) => {
              const price = pkg.isCustom ? null : pkg.prices[billingCycle];
              const trialUrl = `${FREE_TRIAL_PATH}?package=${pkg.id}&cycle=${billingCycle}`;

              return (
                <article className="mk-pkg" key={pkg.id}>
                  <div className="mk-pkg-head">
                    <h3 className="mk-pkg-name">{pkg.name}</h3>
                    <div className="mk-pkg-lic">{pkg.licenceLabel}</div>

                    {pkg.isCustom ? (
                      <>
                        <div className="mk-pkg-price">Contact Sales</div>
                        <div className="mk-pkg-note">Custom quotation</div>
                      </>
                    ) : (
                      <>
                        <div className="mk-pkg-price">
                          {CURRENCY_SYMBOL}
                          {price.toLocaleString()}
                        </div>
                        <div className="mk-pkg-note">
                          {activeCycleMeta.label} · {activeCycleMeta.note}
                        </div>
                      </>
                    )}
                  </div>

                  <ul className="mk-pkg-feats">
                    {PACKAGE_FEATURES.map((feat) => (
                      <li key={feat.id}>
                        <span style={{ color: C.success, fontWeight: 800, flexShrink: 0 }} aria-hidden="true">✓</span>
                        <span>{feat.label}</span>
                      </li>
                    ))}
                  </ul>

                  <div style={{ marginTop: 18 }}>
                    {pkg.isCustom ? (
                      <a
                        href={CORPORATE_ENQUIRY_PATH}
                        onClick={go(CORPORATE_ENQUIRY_PATH)}
                        className="mk-btn mk-ghost-dark"
                        style={{ width: "100%", padding: "11px 14px", fontSize: 13 }}
                      >
                        Contact Sales
                      </a>
                    ) : (
                      <a
                        href={trialUrl}
                        onClick={go(trialUrl)}
                        className="mk-btn mk-gold"
                        style={{ width: "100%", padding: "11px 14px", fontSize: 13 }}
                      >
                        Request Free Trial
                      </a>
                    )}
                  </div>
                </article>
              );
            })}
          </div>

          {/* Comprehensive Package Comparison Table */}
          <div className="mk-cmp-wrap">
            <h3 className="mk-h2" style={{ fontSize: "clamp(20px,2.8vw,26px)" }}>
              Compare all packages
            </h3>
            <p className="mk-sub" style={{ marginBottom: 16, fontSize: 14 }}>
              Every package includes the exact same platform features. Only commander licence capacity and price differ.
            </p>

            {/* Desktop/Tablet Table */}
            <div className="mk-cmp-desktop">
              <table className="mk-cmp-table">
                <thead>
                  <tr>
                    <th>Included Feature</th>
                    {PACKAGES.map((pkg) => (
                      <th key={pkg.id} style={{ textAlign: "center" }}>
                        <div>{pkg.name.replace("RAFEL ", "")}</div>
                        <div style={{ fontSize: 11, fontWeight: 600, color: C.goldLight }}>
                          {pkg.licences ? `${pkg.licences} licences` : "100+ licences"}
                        </div>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {PACKAGE_FEATURES.map((feat) => (
                    <tr key={feat.id}>
                      <td style={{ fontWeight: 600, color: C.navy }}>{feat.label}</td>
                      {PACKAGES.map((pkg) => (
                        <td key={pkg.id} style={{ textAlign: "center", fontWeight: 800, color: C.success }}>
                          ✓
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile Stacked Comparison (No Horizontal Overflow) */}
            <div className="mk-cmp-mobile">
              {PACKAGE_FEATURES.map((feat) => (
                <details className="mk-cmp-item" key={feat.id}>
                  <summary>
                    <span>{feat.label}</span>
                    <span style={{ color: C.success, fontWeight: 800 }}>✓ All</span>
                  </summary>
                  <ul>
                    {PACKAGES.map((pkg) => (
                      <li key={pkg.id}>
                        <span>{pkg.name}</span>
                        <strong style={{ color: C.success }}>✓ Included</strong>
                      </li>
                    ))}
                  </ul>
                </details>
              ))}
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
            Start with a 7-day free trial or request a corporate quotation for your team.
          </p>
          <div className="mk-cta" style={{ justifyContent: "center" }}>
            <a href={FREE_TRIAL_PATH} className="mk-btn mk-gold" onClick={go(FREE_TRIAL_PATH)}>
              Request Free Trial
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
            <a href={FREE_TRIAL_PATH} onClick={go(FREE_TRIAL_PATH)}>Request Free Trial</a> ·{" "}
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