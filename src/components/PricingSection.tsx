import React, { useState } from "react";
import {
  BILLING_META,
  BillingCycle,
  formatNgn,
  getPackagePrice,
  PACKAGE_FEATURES,
  RAFEL_PACKAGES,
  RafelPackage,
} from "../config/rafelPricing";

interface PricingSectionProps {
  onRequestTrial: (pkg: RafelPackage, cycle: BillingCycle) => void;
  onContactSales: (pkg: RafelPackage) => void;
}

export const PricingSection: React.FC<PricingSectionProps> = ({
  onRequestTrial,
  onContactSales,
}) => {
  const [cycle, setCycle] = useState<BillingCycle>("monthly");

  return (
    <section id="pricing" className="bg-white py-16 text-[#0A192F]">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="max-w-3xl">
          <p className="text-xs font-semibold uppercase tracking-widest text-[#B8860B]">
            Corporate Subscription Packages
          </p>
          <h2 className="mt-2 text-3xl font-bold tracking-tight text-[#0A192F] sm:text-4xl">
            Transparent Pricing Based on Commander Capacity
          </h2>
          <p className="mt-4 text-sm leading-6 text-slate-700 sm:text-base">
            Every RAFEL subscription includes full platform access, priority customer support,
            assisted onboarding and all available operational reporting capabilities. Choose your
            package based on the number of commander licences your organization requires.
          </p>
          <p className="mt-2 text-xs text-slate-600">
            Formula: ₦61,500 monthly platform fee + ₦3,500 per commander licence. Features marked{" "}
            <span className="font-medium text-[#0A192F]">Planned</span> are in active rollout and
            not yet live in production.
          </p>
        </div>

        {/* Billing Cycle Selector */}
        <div className="mt-8 inline-flex flex-wrap gap-2 border border-slate-200 bg-slate-50 p-1.5">
          {(["monthly", "quarterly", "annually"] as BillingCycle[]).map((key) => {
            const active = cycle === key;
            const meta = BILLING_META[key];
            return (
              <button
                key={key}
                type="button"
                onClick={() => setCycle(key)}
                className={`px-4 py-2 text-sm font-medium transition-colors ${
                  active
                    ? "bg-[#0A192F] text-white"
                    : "bg-transparent text-[#0A192F] hover:bg-slate-200/70"
                }`}
              >
                <span>{meta.label}</span>
                {key !== "monthly" && (
                  <span
                    className={`ml-2 text-xs ${
                      active ? "text-[#FACC15]" : "text-[#9A6B00]"
                    }`}
                  >
                    {meta.discountLabel}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Package Cards (Identical Feature List on Every Card) */}
        <div className="mt-8 grid gap-5 md:grid-cols-2 xl:grid-cols-5">
          {RAFEL_PACKAGES.map((pkg) => {
            const price = getPackagePrice(pkg, cycle);
            const meta = BILLING_META[cycle];

            return (
              <article
                key={pkg.id}
                className="flex flex-col border border-slate-200 bg-white p-5"
              >
                <div className="border-b border-slate-200 pb-4">
                  <h3 className="text-lg font-bold text-[#0A192F]">{pkg.name}</h3>
                  <p className="mt-1 text-sm font-semibold text-[#9A6B00]">{pkg.licenceLabel}</p>

                  <div className="mt-4">
                    {pkg.isCustom || price === null ? (
                      <div className="text-2xl font-bold text-[#0A192F]">Contact Sales</div>
                    ) : (
                      <>
                        <div className="text-2xl font-bold text-[#0A192F]">
                          {formatNgn(price)}
                        </div>
                        <div className="mt-1 text-xs text-slate-600">
                          {meta.label} · {meta.discountLabel}
                        </div>
                        <div className="text-xs text-slate-500">{meta.monthsChargedLabel}</div>
                      </>
                    )}
                  </div>
                </div>

                {/* Full Feature List */}
                <ul className="mt-4 flex-1 space-y-2 text-xs text-slate-700">
                  {PACKAGE_FEATURES.map((feat) => (
                    <li key={feat.id} className="flex items-start gap-2">
                      <span className="mt-0.5 font-bold text-[#0A192F]" aria-hidden="true">
                        ✓
                      </span>
                      <span className="flex-1">
                        {feat.label}
                        {feat.status === "planned" && (
                          <span className="ml-1.5 inline-block border border-amber-300 bg-amber-50 px-1.5 py-0.5 text-[10px] font-medium text-amber-900">
                            Planned
                          </span>
                        )}
                      </span>
                    </li>
                  ))}
                </ul>

                <div className="mt-6 pt-3 border-t border-slate-100">
                  {pkg.isCustom ? (
                    <button
                      type="button"
                      onClick={() => onContactSales(pkg)}
                      className="w-full border border-[#0A192F] bg-white px-4 py-2.5 text-sm font-semibold text-[#0A192F] hover:bg-slate-50"
                    >
                      Contact Sales
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onRequestTrial(pkg, cycle)}
                      className="w-full bg-[#0A192F] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#13294B]"
                    >
                      Request Free Trial
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>

        {/* Comparison Table: Desktop/Tablet Matrix */}
        <div className="mt-14">
          <h3 className="text-xl font-bold text-[#0A192F]">Package Feature Comparison</h3>
          <p className="mt-1 text-sm text-slate-600">
            All five packages include the same operational capabilities.
          </p>

          <div className="mt-4 hidden overflow-x-auto border border-slate-200 md:block">
            <table className="w-full border-collapse text-left text-sm">
              <thead className="bg-[#0A192F] text-white">
                <tr>
                  <th className="p-3 font-semibold">Included Feature</th>
                  {RAFEL_PACKAGES.map((pkg) => (
                    <th key={pkg.id} className="p-3 font-semibold">
                      <div>{pkg.name}</div>
                      <div className="text-xs font-normal text-[#FACC15]">
                        {pkg.licenceLabel}
                      </div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {PACKAGE_FEATURES.map((feat) => (
                  <tr key={feat.id} className="even:bg-slate-50/60">
                    <td className="p-3 font-medium text-[#0A192F]">
                      {feat.label}
                      {feat.status === "planned" && (
                        <span className="ml-2 border border-amber-300 bg-amber-50 px-1.5 py-0.5 text-[10px] font-medium text-amber-900">
                          Planned
                        </span>
                      )}
                    </td>
                    {RAFEL_PACKAGES.map((pkg) => (
                      <td key={pkg.id} className="p-3 text-center font-bold text-[#0A192F]">
                        ✓
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Comparison Table: Mobile Stacked View (No Horizontal Overflow) */}
          <div className="mt-4 space-y-3 md:hidden">
            {PACKAGE_FEATURES.map((feat) => (
              <details
                key={feat.id}
                className="border border-slate-200 bg-white p-3"
              >
                <summary className="cursor-pointer list-none text-sm font-semibold text-[#0A192F]">
                  <div className="flex items-center justify-between gap-2">
                    <span>{feat.label}</span>
                    {feat.status === "planned" && (
                      <span className="shrink-0 border border-amber-300 bg-amber-50 px-1.5 py-0.5 text-[10px] font-medium text-amber-900">
                        Planned
                      </span>
                    )}
                  </div>
                </summary>
                <ul className="mt-2.5 space-y-1 border-t border-slate-100 pt-2 text-xs text-slate-700">
                  {RAFEL_PACKAGES.map((pkg) => (
                    <li key={pkg.id} className="flex items-center justify-between">
                      <span>{pkg.name}</span>
                      <span className="font-bold text-[#0A192F]">✓ Included</span>
                    </li>
                  ))}
                </ul>
              </details>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};