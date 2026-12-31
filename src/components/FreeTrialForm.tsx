import React, { useState } from "react";
import { supabase } from "../lib/supabase"; // adjust path to your existing client
import { BillingCycle, RafelPackage } from "../config/rafelPricing";

interface FreeTrialFormProps {
  initialPackage?: RafelPackage | null;
  initialCycle?: BillingCycle;
  onSuccess?: () => void;
  onCancel?: () => void;
}

const ORG_TYPES = [
  "Private Security Company",
  "Executive Protection / Escort",
  "Corporate Security Department",
  "Logistics & Convoy Operations",
  "Oil & Gas / Energy",
  "Government / Agency",
  "Other",
];

export const FreeTrialForm: React.FC<FreeTrialFormProps> = ({
  initialPackage = null,
  initialCycle = "monthly",
  onSuccess,
  onCancel,
}) => {
  const [organizationName, setOrganizationName] = useState("");
  const [contactName, setContactName] = useState("");
  const [officialEmail, setOfficialEmail] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [organizationType, setOrganizationType] = useState(ORG_TYPES[0]);
  const [expectedLicences, setExpectedLicences] = useState(
    initialPackage?.commanderLicences ?? 10
  );
  const [additionalInfo, setAdditionalInfo] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      const { error: insertError } = await supabase
        .from("trial_applications")
        .insert({
          organization_name: organizationName.trim(),
          contact_name: contactName.trim(),
          official_email: officialEmail.trim().toLowerCase(),
          phone_number: phoneNumber.trim(),
          organization_type: organizationType,
          expected_commander_licences: Number(expectedLicences),
          selected_package_id: initialPackage?.id ?? null,
          preferred_billing_cycle: initialCycle,
          additional_info: additionalInfo.trim() || null,
          status: "pending",
        });

      if (insertError) {
        if (insertError.code === "23505") {
          setError(
            "An active or pending free trial application already exists for this email address. Please contact sales if your organization needs an exception."
          );
        } else {
          setError(insertError.message);
        }
        return;
      }

      setSubmitted(true);
      onSuccess?.();
    } catch (err: any) {
      setError(err?.message ?? "Unable to submit your trial request. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  if (submitted) {
    return (
      <div className="border border-slate-200 bg-white p-6 text-[#0A192F]">
        <p className="text-xs font-semibold uppercase tracking-widest text-[#B8860B]">
          Application Received
        </p>
        <h3 className="mt-2 text-2xl font-bold">7-Day Free Trial Requested</h3>
        <p className="mt-3 text-sm leading-6 text-slate-700">
          Thank you, <span className="font-semibold">{contactName}</span>. Your free trial
          application for <span className="font-semibold">{organizationName}</span> is now pending
          review by the RAFEL team. No payment has been charged.
        </p>
        <p className="mt-2 text-sm leading-6 text-slate-700">
          Once approved, your 7-day trial period will begin on your approved activation date, and
          we will send onboarding instructions to{" "}
          <span className="font-semibold">{officialEmail}</span>.
        </p>
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="mt-6 bg-[#0A192F] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#13294B]"
          >
            Back to Website
          </button>
        )}
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="border border-slate-200 bg-white p-6 text-[#0A192F]"
    >
      <div className="border-b border-slate-200 pb-4">
        <p className="text-xs font-semibold uppercase tracking-widest text-[#B8860B]">
          7-Day Free Trial
        </p>
        <h3 className="mt-1 text-2xl font-bold">Request a Corporate Free Trial</h3>
        <p className="mt-1 text-sm text-slate-600">
          No payment required. Full platform access, assisted onboarding, and customer support
          during your approved 7-day trial period.
        </p>
      </div>

      {error && (
        <div className="mt-4 border border-red-300 bg-red-50 px-3 py-2 text-sm text-red-800">
          {error}
        </div>
      )}

      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label className="block text-xs font-semibold uppercase tracking-wide text-slate-700">
            Organization Name *
          </label>
          <input
            type="text"
            required
            value={organizationName}
            onChange={(e) => setOrganizationName(e.target.value)}
            placeholder="e.g., Sentinel Mobility Services Ltd"
            className="mt-1 w-full border border-slate-300 px-3 py-2 text-sm focus:border-[#0A192F] focus:outline-none"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold uppercase tracking-wide text-slate-700">
            Contact Person Name *
          </label>
          <input
            type="text"
            required
            value={contactName}
            onChange={(e) => setContactName(e.target.value)}
            placeholder="Full name"
            className="mt-1 w-full border border-slate-300 px-3 py-2 text-sm focus:border-[#0A192F] focus:outline-none"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold uppercase tracking-wide text-slate-700">
            Official Email Address *
          </label>
          <input
            type="email"
            required
            value={officialEmail}
            onChange={(e) => setOfficialEmail(e.target.value)}
            placeholder="name@company.com"
            className="mt-1 w-full border border-slate-300 px-3 py-2 text-sm focus:border-[#0A192F] focus:outline-none"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold uppercase tracking-wide text-slate-700">
            Phone Number *
          </label>
          <input
            type="tel"
            required
            value={phoneNumber}
            onChange={(e) => setPhoneNumber(e.target.value)}
            placeholder="+234..."
            className="mt-1 w-full border border-slate-300 px-3 py-2 text-sm focus:border-[#0A192F] focus:outline-none"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold uppercase tracking-wide text-slate-700">
            Organization Type *
          </label>
          <select
            value={organizationType}
            onChange={(e) => setOrganizationType(e.target.value)}
            className="mt-1 w-full border border-slate-300 bg-white px-3 py-2 text-sm focus:border-[#0A192F] focus:outline-none"
          >
            {ORG_TYPES.map((type) => (
              <option key={type} value={type}>
                {type}
              </option>
            ))}
          </select>
        </div>

        <div className="sm:col-span-2">
          <label className="block text-xs font-semibold uppercase tracking-wide text-slate-700">
            Expected Number of Commander Licences *
          </label>
          <input
            type="number"
            min={1}
            required
            value={expectedLicences}
            onChange={(e) => setExpectedLicences(Number(e.target.value))}
            className="mt-1 w-full border border-slate-300 px-3 py-2 text-sm focus:border-[#0A192F] focus:outline-none"
          />
        </div>

        <div className="sm:col-span-2">
          <label className="block text-xs font-semibold uppercase tracking-wide text-slate-700">
            Additional Information (Optional)
          </label>
          <textarea
            rows={3}
            value={additionalInfo}
            onChange={(e) => setAdditionalInfo(e.target.value)}
            placeholder="Share operational regions, convoy/escort workflows, or preferred onboarding date."
            className="mt-1 w-full border border-slate-300 px-3 py-2 text-sm focus:border-[#0A192F] focus:outline-none"
          />
        </div>
      </div>

      <div className="mt-6 flex flex-wrap items-center justify-end gap-3 border-t border-slate-100 pt-4">
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            Cancel
          </button>
        )}
        <button
          type="submit"
          disabled={submitting}
          className="bg-[#0A192F] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#13294B] disabled:opacity-60"
        >
          {submitting ? "Submitting..." : "Submit Free Trial Request"}
        </button>
      </div>
    </form>
  );
};