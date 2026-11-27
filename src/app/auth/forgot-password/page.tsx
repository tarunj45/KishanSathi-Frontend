"use client";

import Link from "next/link";
import { ArrowRight, Languages, ShieldCheck, MessageSquareText } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useLanguage } from "@/lib/use-language";

const strings = {
  en: {
    eyebrow: "Forgot password",
    title: "Recover access to your farmer account",
    body: "Use this recovery screen to restore account access through a future SMS, OTP, or support-assisted reset flow.",
    field: "Mobile number or email",
    send: "Send reset link",
    back: "Back to login",
    note1: "Future reset flows can connect to SMS or OTP verification.",
    note2: "Support-assisted recovery can be added without changing this UI.",
    note3: "This screen is available in Hindi and English — switch from the language toggle.",
  },
  hi: {
    eyebrow: "पासवर्ड भूल गए",
    title: "अपने किसान खाते तक दोबारा पहुँचें",
    body: "इस स्क्रीन से आगे चलकर SMS, OTP या सहायता टीम की मदद से पासवर्ड बदलकर खाता वापस पा सकेंगे।",
    field: "मोबाइल नंबर या ईमेल",
    send: "रीसेट लिंक भेजें",
    back: "लॉगिन पर वापस जाएँ",
    note1: "आगे पासवर्ड रीसेट को SMS या OTP जाँच से जोड़ा जा सकता है।",
    note2: "सहायता टीम की मदद से खाता वापस पाने की सुविधा इसी स्क्रीन में जोड़ी जा सकती है।",
    note3: "यह स्क्रीन हिंदी और अंग्रेज़ी दोनों में है — भाषा बटन से बदलें।",
  },
};

export default function ForgotPasswordPage() {
  const { lang } = useLanguage();
  const t = strings[lang];

  return (
    <section className="grid w-full gap-6 lg:grid-cols-[1fr_0.9fr]">
      <Card className="p-6 sm:p-8">
        <div className="max-w-xl space-y-4">
          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-emerald-700">
            {t.eyebrow}
          </p>
          <h1 className="text-3xl font-semibold text-slate-900 sm:text-4xl">{t.title}</h1>
          <p className="text-base leading-7 text-slate-600">{t.body}</p>

          <label className="block space-y-2 text-sm font-medium text-slate-700">
            <span>{t.field}</span>
            <input
              className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 outline-none ring-0 placeholder:text-slate-400 focus:border-emerald-400"
              type="text"
              placeholder="98765 43210"
            />
          </label>

          <div className="flex flex-wrap gap-3 pt-2">
            <Button>
              {t.send}
              <ArrowRight className="h-4 w-4" aria-hidden />
            </Button>
            <Link href="/?auth=login">
              <Button variant="secondary">{t.back}</Button>
            </Link>
          </div>
        </div>
      </Card>

      <Card className="p-6 sm:p-8">
        <div className="space-y-3 text-sm text-slate-600">
          <div className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-4">
            <ShieldCheck className="h-5 w-5 shrink-0 text-emerald-600" aria-hidden />
            {t.note1}
          </div>
          <div className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-4">
            <MessageSquareText className="h-5 w-5 shrink-0 text-emerald-600" aria-hidden />
            {t.note2}
          </div>
          <div className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-4">
            <Languages className="h-5 w-5 shrink-0 text-emerald-600" aria-hidden />
            {t.note3}
          </div>
        </div>
      </Card>
    </section>
  );
}
