import { useEffect } from "react";
import { AuthProvider, useAuth } from "./auth/AuthContext.jsx";
import LoginScreen from "./auth/LoginScreen.jsx";
import ChangePasswordScreen from "./auth/ChangePasswordScreen.jsx";
import NoAccess from "./auth/NoAccess.jsx";
import AccountMenu from "./auth/AccountMenu.jsx";
import AdminPage from "./admin/CommanderManagement.jsx";
import HomePage from "./HomePage.jsx";
import RegisterPage from "./RegisterPage.jsx";
import RegisterSuccessPage from "./RegisterSuccessPage.jsx";
import CorporateEnquiryPage from "./CorporateEnquiryPage.jsx";
import SuperadminDashboard from "./components/SuperadminDashboard.jsx";
import { CommanderApp } from "./App.jsx";
import ControlRoom from "./ControlRoom.jsx";
import { navigate, usePath } from "./lib/nav.js";
import { FontStyles, RafelLogo, C } from "./ui.jsx";

// Which screen does this role get at this URL? (Pure function, unit-tested.)
export function resolveView(profile, path) {
  if (profile.role === "superadmin") {
    return { view: "superadmin", canonical: "/superadmin" };
  }
  if (profile.role === "commander") {
    return { view: "commander", canonical: "/" };
  }
  if (profile.role === "company_admin") {
    if (path.startsWith("/control")) return { view: "control", canonical: "/control" };
    return { view: "admin", canonical: "/admin" };
  }
  // regional_control and control_room are strictly locked to /control (never /admin)
  if (profile.role === "regional_control" || profile.role === "control_room") {
    return { view: "control", canonical: "/control" };
  }
  return { view: "control", canonical: "/control" };
}

// Adapts the new profile to the `user` object the existing CommanderApp already expects.
export function toCommanderUser(profile) {
  return {
    id: profile.id,
    fullName: profile.full_name,
    username: profile.username || profile.email, // stable + unique per commander
    email: profile.email,
    companyName: profile.company_name || profile.companies?.name || "",
    regionId: profile.region_id || null,
    regionState: profile.region_state || "",
  };
}

function Splash() {
  return (
    <div style={{ minHeight: "100vh", background: C.bg, display: "flex", alignItems: "center", justifyContent: "center" }}>
      <FontStyles />
      <div style={{ opacity: 0.9 }}><RafelLogo size={64} /></div>
    </div>
  );
}

function Router() {
  const { loading, session, profile, error, signOut } = useAuth();
  const path = usePath();
  const currentPathname = (path || "/").split("?")[0];

  const ready = !!(session && profile && profile.status === "active" && !profile.must_change_password);
  const target = ready ? resolveView(profile, currentPathname) : null;

  useEffect(() => {
    if (target && currentPathname !== target.canonical) {
      const search = window.location.search || "";
      const nextUrl = target.canonical === "/control" ? `${target.canonical}${search}` : target.canonical;
      navigate(nextUrl, { replace: true });
    }
  }, [target?.canonical, currentPathname]);

  if (loading) return <Splash />;
  if (!session) {
    // Installed app (home-screen / Capacitor) goes straight to sign-in; website visitors see the homepage.
    const installed = !!window.Capacitor || window.matchMedia?.("(display-mode: standalone)").matches;
    if (currentPathname === "/register" || currentPathname === "/request-trial") return <RegisterPage />;
    if (currentPathname === "/register/success") return <RegisterSuccessPage />;
    if (currentPathname === "/contact-sales") return <CorporateEnquiryPage />;
    if (currentPathname === "/" && !installed) return <HomePage />;

    return <LoginScreen />;
  }
  if (error) return <NoAccess reason="error" />;
  if (!profile) return <NoAccess reason="no-profile" />;
  if (profile.status !== "active") return <NoAccess reason="deactivated" />;
  if (profile.must_change_password) return <ChangePasswordScreen />;

  if (target.view === "superadmin") return <SuperadminDashboard />;
  if (target.view === "commander") return <CommanderApp user={toCommanderUser(profile)} onLogout={signOut} />;
  if (target.view === "admin") return <AdminPage />;
  return <ControlRoom headerExtra={<AccountMenu />} />;
}

export default function Root() {
  return (
    <AuthProvider>
      <Router />
    </AuthProvider>
  );
}
