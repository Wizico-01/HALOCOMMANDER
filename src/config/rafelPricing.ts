export type BillingCycle = "monthly" | "quarterly" | "annually";

export type FeatureStatus = "live" | "planned";

export interface PackageFeature {
  id: string;
  label: string;
  status: FeatureStatus;
}

export interface RafelPackage {
  id: "essential" | "standard" | "advanced" | "premium" | "custom";
  name: string;
  licenceLabel: string;
  commanderLicences: number | null; // null = Contact Sales (100+)
  monthlyPriceNgn: number | null;
  quarterlyPriceNgn: number | null;
  annualPriceNgn: number | null;
  isCustom?: boolean;
}

export const PLATFORM_FEE_NGN = 61_500;
export const PER_COMMANDER_NGN = 3_500;

export const BILLING_META: Record<
  BillingCycle,
  { label: string; discountLabel: string; monthsChargedLabel: string }
> = {
  monthly: {
    label: "Monthly",
    discountLabel: "No discount",
    monthsChargedLabel: "Billed monthly",
  },
  quarterly: {
    label: "Quarterly",
    discountLabel: "5% discount",
    monthsChargedLabel: "Paid upfront (3 months)",
  },
  annually: {
    label: "Annually",
    discountLabel: "10% discount",
    monthsChargedLabel: "Paid upfront (12 months)",
  },
};

export const RAFEL_PACKAGES: RafelPackage[] = [
  {
    id: "essential",
    name: "RAFEL Essential",
    licenceLabel: "10 Commander Licences",
    commanderLicences: 10,
    monthlyPriceNgn: 96_500,
    quarterlyPriceNgn: 275_025,
    annualPriceNgn: 1_042_200,
  },
  {
    id: "standard",
    name: "RAFEL Standard",
    licenceLabel: "20 Commander Licences",
    commanderLicences: 20,
    monthlyPriceNgn: 131_500,
    quarterlyPriceNgn: 374_775,
    annualPriceNgn: 1_420_200,
  },
  {
    id: "advanced",
    name: "RAFEL Advanced",
    licenceLabel: "50 Commander Licences",
    commanderLicences: 50,
    monthlyPriceNgn: 236_500,
    quarterlyPriceNgn: 674_025,
    annualPriceNgn: 2_554_200,
  },
  {
    id: "premium",
    name: "RAFEL Premium",
    licenceLabel: "100 Commander Licences",
    commanderLicences: 100,
    monthlyPriceNgn: 411_500,
    quarterlyPriceNgn: 1_172_775,
    annualPriceNgn: 4_444_200,
  },
  {
    id: "custom",
    name: "RAFEL Custom",
    licenceLabel: "Above 100 Commander Licences",
    commanderLicences: null,
    monthlyPriceNgn: null,
    quarterlyPriceNgn: null,
    annualPriceNgn: null,
    isCustom: true,
  },
];

// Identical across all five packages — no feature gating by tier.
export const PACKAGE_FEATURES: PackageFeature[] = [
  { id: "commander_reporting", label: "Commander reporting application", status: "live" },
  { id: "control_room_dashboard", label: "Centralized control room dashboard", status: "live" },
  { id: "arrival_departure", label: "Arrival and departure reporting", status: "live" },
  { id: "panic_alerts", label: "Panic button and emergency alerts", status: "live" },
  { id: "report_filtering", label: "Report filtering and search", status: "live" },
  { id: "report_history", label: "Operational report history", status: "live" },
  { id: "multi_control_room", label: "Multiple control room accounts", status: "planned" },
  { id: "licence_reassignment", label: "Licence management and reassignment", status: "planned" },
  { id: "audit_logs", label: "Audit logs", status: "planned" },
  { id: "org_admin_dashboard", label: "Organization administrator dashboard", status: "live" },
  { id: "subscription_management", label: "Subscription management", status: "planned" },
  { id: "payment_invoices", label: "Payment history and downloadable invoices", status: "planned" },
  { id: "priority_support", label: "Priority customer support", status: "live" },
  { id: "assisted_onboarding", label: "Assisted onboarding", status: "live" },
  { id: "training", label: "Commander and control room training", status: "live" },
];

export function formatNgn(amount: number): string {
  return `₦${amount.toLocaleString("en-NG")}`;
}

export function getPackagePrice(pkg: RafelPackage, cycle: BillingCycle): number | null {
  if (pkg.isCustom) return null;
  if (cycle === "monthly") return pkg.monthlyPriceNgn;
  if (cycle === "quarterly") return pkg.quarterlyPriceNgn;
  return pkg.annualPriceNgn;
}