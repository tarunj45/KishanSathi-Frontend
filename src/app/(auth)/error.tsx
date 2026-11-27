"use client";

import Link from "next/link";
import { useEffect } from "react";

import { Button } from "@/components/ui/button";
import { useLanguage } from "@/lib/use-language";

const strings = {
  en: {
    eyebrow: "Auth screen error",
    title: "Authentication UI failed to load.",
    body: "The login or signup shell encountered an unexpected frontend issue. Try again or go back home.",
    retry: "Retry",
    home: "Home",
  },
  hi: {
    eyebrow: "लॉगिन स्क्रीन में त्रुटि",
    title: "लॉगिन स्क्रीन लोड नहीं हो सकी।",
    body: "लॉगिन या साइन-अप पेज में अचानक कोई दिक्कत आ गई। फिर कोशिश करें या होम पेज पर लौटें।",
    retry: "फिर कोशिश करें",
    home: "होम",
  },
};

export default function AuthError({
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
          <Link href="/">
            <Button variant="secondary">{t.home}</Button>
          </Link>
        </div>
      </div>
    </section>
  );
}
