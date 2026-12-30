import React from "react";

export const metadata = {
  title: "Privacy Policy | Dr.Chetan's Homeo",
  description: "Privacy Policy for Dr.Chetan's Homeo & CRM Services.",
};

export default function PrivacyPolicyPage() {
  return (
    <main className="min-h-screen bg-slate-50 py-12 px-4 sm:px-6">
      <div className="max-w-3xl mx-auto bg-white rounded-2xl border border-slate-200 p-8 shadow-xs space-y-6 text-slate-700 text-sm leading-relaxed">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">Privacy Policy</h1>
          <p className="text-xs text-slate-500 mt-1">Dr.Chetan's Homeo</p>
        </div>

        <section className="space-y-2">
          <h2 className="text-base font-bold text-slate-900">1. Information We Collect</h2>
          <p>
            Dr.Chetan's Homeo collects contact and consultation information that you voluntarily
            provide through our clinic websites, mobile applications, appointment forms, and
            Meta (Facebook/Instagram) Lead Forms, including your name, phone number, email address,
            preferred clinic branch, and health consultation enquiry details.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-bold text-slate-900">2. How We Use Your Information</h2>
          <p>
            Your information is used strictly to schedule clinic or online homeopathic consultations,
            provide follow-up care, share prescriptions and diet plans, and respond to your enquiries.
            We do not sell or rent your personal data to third parties.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-bold text-slate-900">3. Data Security &amp; Retention</h2>
          <p>
            We implement industry-standard access controls and encrypted transport (HTTPS) to protect
            your personal and medical enquiry information. Records are retained only as long as
            necessary to provide clinical care and fulfill legal obligations.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-bold text-slate-900">4. Data Deletion &amp; Contact</h2>
          <p>
            You may request access, correction, or deletion of your account and personal enquiry data
            at any time via the Dr.Chetan's Homeo Patient App or by contacting us at{" "}
            <a href="mailto:support@spiritualhomeo.com" className="text-[#d50f0e] font-semibold underline">
              support@spiritualhomeo.com
            </a>
            .
          </p>
        </section>
      </div>
    </main>
  );
}
