"use client";

import Link from "next/link";
import { useEffect } from "react";

import { Button } from "@/components/ui/button";
import { useLanguage } from "@/lib/use-language";

const strings = {
  en: {
    eyebrow: "Something went wrong",
    title: "We could not load this page.",
    body: "The frontend shell hit an unexpected issue. You can retry or return to the dashboard.",
    retry: "Try again",
    dashboard: "Go to dashboard",
  },
  hi: {
    eyebrow: "कुछ गड़बड़ हो गई",
    title: "हम यह पेज लोड नहीं कर सके।",
    body: "ऐप में अचानक कोई दिक्कत आ गई। आप फिर कोशिश कर सकते हैं या डैशबोर्ड पर लौट सकते हैं।",
    retry: "फिर कोशिश करें",
    dashboard: "डैशबोर्ड पर जाएँ",
  },
};

export default function GlobalError({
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
    <html lang={lang}>
      <body className="bg-app-gradient px-4 py-10 text-slate-900">
        <main
          role="alert"
          className="mx-auto flex min-h-[70vh] max-w-xl flex-col items-start justify-center gap-4 rounded-3xl border border-slate-200 bg-white p-8 shadow-sm"
        >
          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-emerald-700">{t.eyebrow}</p>
          <h1 className="text-3xl font-semibold">{t.title}</h1>
          <p className="text-sm leading-6 text-slate-600">{t.body}</p>
          <div className="flex flex-wrap gap-3">
            <Button onClick={reset}>{t.retry}</Button>
            <Link href="/dashboard">
              <Button variant="secondary">{t.dashboard}</Button>
            </Link>
          </div>
        </main>
      </body>
    </html>
  );
}
