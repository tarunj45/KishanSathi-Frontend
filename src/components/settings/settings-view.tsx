"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  Accessibility,
  BookOpen,
  CheckCircle2,
  CloudOff,
  Info,
  Languages,
  Loader2,
  Server,
  Settings,
  UserRoundCog,
} from "lucide-react";

import { buttonStyles } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { TEXT_SIZES, useTextSize, type TextSize } from "@/lib/text-size";
import { getToken, useAuth } from "@/lib/use-auth";
import { useLanguage, type Lang } from "@/lib/use-language";
import { cn } from "@/lib/utils";

import { API_BASE, APP_VERSION } from "./app-info";
import { DataSection } from "./data-section";
import { RadioCards, SettingsSection } from "./settings-ui";
import { UnitsSection } from "./units-section";
import { VoiceSection } from "./voice-section";


const strings = {
  en: {
    eyebrow: "Settings",
    title: "Make Kisan Sathi work your way",
    subtitle: "Language, voice, text size, land units and the data kept on this device.",
    jump: "Jump to",
    nav: {
      language: "Language",
      voice: "Voice",
      accessibility: "Text size",
      units: "Units",
      data: "Data & privacy",
      about: "About",
    },
    langTitle: "Language",
    langDesc: "Choose the language for menus, advice and voice replies.",
    langLegend: "App language",
    english: "English",
    hindi: "हिंदी (Hindi)",
    englishHint: "Menus and advice in English",
    hindiHint: "मेनू और सलाह हिंदी में",
    saving: "Saving to your account…",
    savedAccount: "Saved to your account — it will follow you on other devices.",
    savedDevice: "Saved on this device. We'll sync it to your account when you're online.",
    savedLocal: "Saved on this device.",
    a11yTitle: "Text size",
    a11yDesc: "Make text and buttons bigger and easier to read. Applies to every page.",
    sizeLegend: "Text size",
    sizes: { normal: "Normal", large: "Large", xl: "Extra large" } as Record<TextSize, string>,
    sizeHints: { normal: "100%", large: "112.5%", xl: "125%" } as Record<TextSize, string>,
    previewLabel: "Preview",
    preview: "Wheat needs light irrigation in 2 days. Today's mandi price: ₹2,450 per quintal.",
    aboutTitle: "About",
    aboutDesc: "Version and system information.",
    version: "App version",
    build: "Build",
    localBuild: "Local development build",
    server: "Server",
    checking: "Checking…",
    online: "Online",
    offline: "Not reachable — you may be offline, or the free server is waking up (can take up to a minute).",
    retry: "Check again",
    helpLink: "Help & how it works",
    profileLink: "Edit farm profile",
    madeFor: "Built for Indian farmers — free to use, works in Hindi and English.",
  },
  hi: {
    eyebrow: "सेटिंग्स",
    title: "किसान साथी को अपने हिसाब से चलाएँ",
    subtitle: "भाषा, आवाज़, अक्षरों का आकार, ज़मीन की इकाई और इस डिवाइस पर रखा डेटा।",
    jump: "सीधे जाएँ",
    nav: {
      language: "भाषा",
      voice: "आवाज़",
      accessibility: "अक्षरों का आकार",
      units: "इकाइयाँ",
      data: "डेटा और गोपनीयता",
      about: "जानकारी",
    },
    langTitle: "भाषा",
    langDesc: "मेनू, सलाह और आवाज़ वाले जवाबों की भाषा चुनें।",
    langLegend: "ऐप की भाषा",
    english: "English (अंग्रेज़ी)",
    hindi: "हिंदी",
    englishHint: "Menus and advice in English",
    hindiHint: "मेनू और सलाह हिंदी में",
    saving: "आपके खाते में सेव हो रहा है…",
    savedAccount: "आपके खाते में सेव हो गया — दूसरे डिवाइस पर भी यही भाषा रहेगी।",
    savedDevice: "इस डिवाइस पर सेव हो गया। ऑनलाइन होने पर इसे खाते में भी सेव कर देंगे।",
    savedLocal: "इस डिवाइस पर सेव हो गया।",
    a11yTitle: "अक्षरों का आकार",
    a11yDesc: "अक्षर और बटन बड़े करें ताकि पढ़ना आसान हो। हर पेज पर लागू होता है।",
    sizeLegend: "अक्षरों का आकार",
    sizes: { normal: "सामान्य", large: "बड़ा", xl: "बहुत बड़ा" } as Record<TextSize, string>,
    sizeHints: { normal: "100%", large: "112.5%", xl: "125%" } as Record<TextSize, string>,
    previewLabel: "झलक",
    preview: "गेहूं में 2 दिन बाद हल्की सिंचाई करें। आज का मंडी भाव: ₹2,450 प्रति क्विंटल।",
    aboutTitle: "जानकारी",
    aboutDesc: "संस्करण और सिस्टम की जानकारी।",
    version: "ऐप संस्करण",
    build: "बिल्ड",
    localBuild: "लोकल डेवलपमेंट बिल्ड",
    server: "सर्वर",
    checking: "जाँच हो रही है…",
    online: "चालू",
    offline: "संपर्क नहीं हो पा रहा — शायद आप ऑफ़लाइन हैं, या मुफ़्त सर्वर चालू हो रहा है (एक मिनट तक लग सकता है)।",
    retry: "फिर जाँचें",
    helpLink: "मदद और यह कैसे काम करता है",
    profileLink: "खेत की प्रोफ़ाइल बदलें",
    madeFor: "भारतीय किसानों के लिए बना — मुफ़्त, हिंदी और अंग्रेज़ी में।",
  },
};

type SaveState = "idle" | "saving" | "account" | "device" | "local";

/** Saves the language to the signed-in user's account. Fails silently. */
async function saveLanguageToAccount(next: Lang): Promise<Record<string, unknown> | null> {
  const token = getToken();
  if (!token) return null;
  try {
    const res = await fetch(`${API_BASE}/auth/me/preferences`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({ language_pref: next }),
    });
    if (!res.ok) return null;
    return (await res.json()) as Record<string, unknown>;
  } catch {
    return null;
  }
}

export function SettingsView() {
  const { lang } = useLanguage();
  const t = strings[lang];
  // Applies the saved text size even if the app shell applier is absent.
  useTextSize();

  const sections: { id: keyof typeof t.nav }[] = [
    { id: "language" },
    { id: "voice" },
    { id: "accessibility" },
    { id: "units" },
    { id: "data" },
    { id: "about" },
  ];

  // Honour /settings#voice style deep links once content has rendered.
  useEffect(() => {
    const hash = window.location.hash.slice(1);
    if (!hash) return;
    const el = document.getElementById(hash);
    if (el) el.scrollIntoView({ block: "start" });
  }, []);

  return (
    <div className="mx-auto max-w-4xl space-y-5">
      <Card className="overflow-hidden p-0">
        <div className="bg-gradient-to-br from-emerald-600 to-emerald-800 p-5 text-white sm:p-7">
          <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-emerald-100">
            <Settings className="h-4 w-4" aria-hidden />
            {t.eyebrow}
          </p>
          <h1 className="mt-2 text-2xl font-semibold sm:text-3xl">{t.title}</h1>
          <p className="mt-1 text-sm leading-6 text-emerald-50/90">{t.subtitle}</p>
        </div>
        <nav aria-label={t.jump} className="scroll-slim flex gap-2 overflow-x-auto px-4 py-3 sm:px-6">
          {sections.map((s) => (
            <a
              key={s.id}
              href={`#${s.id}`}
              className="shrink-0 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:border-emerald-300 hover:bg-emerald-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
            >
              {t.nav[s.id]}
            </a>
          ))}
        </nav>
      </Card>

      <LanguageSection />
      <VoiceSection />
      <TextSizeSection />
      <UnitsSection />
      <DataSection />
      <AboutSection />
    </div>
  );
}

function LanguageSection() {
  const { lang, setLang } = useLanguage();
  const t = strings[lang];
  const { user, updateUser } = useAuth();
  const [state, setState] = useState<SaveState>("idle");

  const choose = async (next: Lang) => {
    if (next === lang) return;
    setLang(next);
    if (!getToken()) {
      setState("local");
      return;
    }
    setState("saving");
    const saved = await saveLanguageToAccount(next);
    if (saved && user) {
      updateUser({ ...user, language_pref: next });
      setState("account");
    } else {
      setState("device");
    }
  };

  const status =
    state === "saving"
      ? t.saving
      : state === "account"
        ? t.savedAccount
        : state === "device"
          ? t.savedDevice
          : state === "local"
            ? t.savedLocal
            : null;

  return (
    <SettingsSection id="language" icon={Languages} title={t.langTitle} description={t.langDesc}>
      <RadioCards<Lang>
        name="app-language"
        legend={t.langLegend}
        value={lang}
        columns={2}
        options={[
          { value: "en", label: t.english, hint: t.englishHint },
          { value: "hi", label: t.hindi, hint: t.hindiHint },
        ]}
        onChange={choose}
      />
      {status ? (
        <p
          role="status"
          className={cn(
            "flex items-center gap-2 text-sm",
            state === "device" ? "text-amber-700" : "text-emerald-700",
          )}
        >
          {state === "saving" ? (
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
          ) : state === "device" ? (
            <CloudOff className="h-4 w-4" aria-hidden />
          ) : (
            <CheckCircle2 className="h-4 w-4" aria-hidden />
          )}
          {status}
        </p>
      ) : null}
    </SettingsSection>
  );
}

function TextSizeSection() {
  const { lang } = useLanguage();
  const t = strings[lang];
  const { size, setSize } = useTextSize();
  const visualSize: Record<TextSize, string> = {
    normal: "text-base",
    large: "text-xl",
    xl: "text-2xl",
  };

  return (
    <SettingsSection id="accessibility" icon={Accessibility} title={t.a11yTitle} description={t.a11yDesc}>
      <RadioCards<TextSize>
        name="text-size"
        legend={t.sizeLegend}
        value={size}
        options={TEXT_SIZES.map((s) => ({
          value: s,
          label: t.sizes[s],
          hint: t.sizeHints[s],
          visual: (
            <span aria-hidden className={cn("font-semibold leading-none text-emerald-700", visualSize[s])}>
              {lang === "hi" ? "अ" : "Aa"}
            </span>
          ),
        }))}
        onChange={setSize}
      />
      <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-4">
        <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">{t.previewLabel}</p>
        <p className="mt-1 text-sm leading-6 text-slate-700">{t.preview}</p>
      </div>
    </SettingsSection>
  );
}

function AboutSection() {
  const { lang } = useLanguage();
  const t = strings[lang];
  const [server, setServer] = useState<"checking" | "online" | "offline">("checking");

  const check = async () => {
    setServer("checking");
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 15000);
    try {
      const res = await fetch(`${API_BASE}/health`, { signal: controller.signal });
      setServer(res.ok ? "online" : "offline");
    } catch {
      setServer("offline");
    } finally {
      window.clearTimeout(timer);
    }
  };

  useEffect(() => {
    void check();
  }, []);

  const sha = process.env.NEXT_PUBLIC_VERCEL_GIT_COMMIT_SHA;
  const env = process.env.NEXT_PUBLIC_VERCEL_ENV;
  const build = sha ? `${env ?? "vercel"} · ${sha.slice(0, 7)}` : t.localBuild;
  let apiHost = API_BASE;
  try {
    apiHost = new URL(API_BASE).host;
  } catch {
    /* keep raw value */
  }

  return (
    <SettingsSection id="about" icon={Info} title={t.aboutTitle} description={t.aboutDesc}>
      <dl className="grid gap-3 sm:grid-cols-3">
        <div className="rounded-2xl bg-slate-50 p-3">
          <dt className="text-xs text-slate-500">{t.version}</dt>
          <dd className="mt-0.5 text-sm font-semibold text-slate-900">Kisan Sathi v{APP_VERSION}</dd>
        </div>
        <div className="rounded-2xl bg-slate-50 p-3">
          <dt className="text-xs text-slate-500">{t.build}</dt>
          <dd className="mt-0.5 truncate text-sm font-semibold text-slate-900">{build}</dd>
        </div>
        <div className="rounded-2xl bg-slate-50 p-3">
          <dt className="flex items-center gap-1 text-xs text-slate-500">
            <Server className="h-3 w-3" aria-hidden />
            {t.server}
          </dt>
          <dd className="mt-0.5 truncate text-sm font-semibold text-slate-900">{apiHost}</dd>
        </div>
      </dl>
      <div className="flex flex-wrap items-center gap-2 text-sm" role="status" aria-live="polite">
        {server === "checking" ? (
          <span className="flex items-center gap-2 text-slate-500">
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
            {t.checking}
          </span>
        ) : server === "online" ? (
          <span className="flex items-center gap-2 text-emerald-700">
            <CheckCircle2 className="h-4 w-4" aria-hidden />
            {t.online}
          </span>
        ) : (
          <>
            <span className="flex items-start gap-2 text-amber-700">
              <CloudOff className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
              {t.offline}
            </span>
            <button
              type="button"
              onClick={() => void check()}
              className="rounded-full border border-slate-200 px-3 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
            >
              {t.retry}
            </button>
          </>
        )}
      </div>
      <div className="flex flex-wrap gap-2">
        <Link href="/help" className={buttonStyles("primary", "px-4 py-2.5")}>
          <BookOpen className="h-4 w-4" aria-hidden />
          {t.helpLink}
        </Link>
        <Link href="/profile" className={buttonStyles("secondary", "px-4 py-2.5")}>
          <UserRoundCog className="h-4 w-4" aria-hidden />
          {t.profileLink}
        </Link>
      </div>
      <p className="text-xs text-slate-500">{t.madeFor}</p>
    </SettingsSection>
  );
}
