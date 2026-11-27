"use client";

import Link from "next/link";
import { useEffect } from "react";

import { Button } from "@/components/ui/button";
import { useLanguage } from "@/lib/use-language";

const strings = {
  en: {
    eyebrow: "Module error",
    title: "This advisory screen could not load.",
    body: "The route shell is ready, but the current module view failed to render. Retry or return to the dashboard.",
    retry: "Retry",
    dashboard: "Dashboard",
  },
  hi: {
    eyebrow: "मॉड्यूल में त्रुटि",
    title: "यह सलाह स्क्रीन लोड नहीं हो सकी।",
    body: "पेज का ढाँचा तैयार है, लेकिन यह हिस्सा दिखाया नहीं जा सका। फिर कोशिश करें या डैशबोर्ड पर लौटें।",
    retry: "फिर कोशिश करें",
    dashboard: "डैशबोर्ड",
  },
};

export default function PortalError({
  error,
  reset,
}: Readonly<{
  error: Error & { digest?: string };
  reset: () => void;
}>) {
  const { lang } = useLanguage();
  const t = strings[lang];

  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <section className="mx-auto flex max-w-3xl flex-col gap-4 px-4 py-10 sm:px-6 lg:px-8">
      <div role="alert" className="rounded-3xl border border-slate-200 bg-white p-8 shadow-sm">
        <p className="text-sm font-semibold uppercase tracking-[0.18em] text-emerald-700">{t.eyebrow}</p>
        <h1 className="mt-3 text-3xl font-semibold text-slate-900">{t.title}</h1>
        <p className="mt-3 text-sm leading-6 text-slate-600">{t.body}</p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Button onClick={reset}>{t.retry}</Button>
          <Link href="/dashboard">
            <Button variant="secondary">{t.dashboard}</Button>
          </Link>
        </div>
      </div>
    </section>
  );
}
