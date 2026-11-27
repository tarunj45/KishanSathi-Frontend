"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Database, LogOut, RefreshCw, RotateCcw, ShieldCheck, Trash2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { setTextSize, TEXT_SIZE_KEY } from "@/lib/text-size";
import { resetUnitPrefs, UNITS_KEY } from "@/lib/units";
import { useAuth } from "@/lib/use-auth";
import { useLanguage, type Lang } from "@/lib/use-language";
import { cn } from "@/lib/utils";
import { resetVoiceSettings, stopSpeech, VOICE_SETTINGS_KEY } from "@/lib/voice-settings";

import { SettingsSection } from "./settings-ui";

type Category = "auth" | "prefs" | "cache";

/** Keys that keep the farmer signed in — never removed by "Clear cache". */
const AUTH_KEYS = ["ks-auth", "ks-token", "ks-user"];
/** Keys holding settings chosen on this screen. */
const PREF_KEYS = ["ks-lang", VOICE_SETTINGS_KEY, TEXT_SIZE_KEY, UNITS_KEY];

/** Friendly names for keys we know about; anything else is shown by key. */
const KNOWN: Record<string, Record<Lang, string>> = {
  "ks-auth": { en: "Signed-in flag", hi: "साइन-इन स्थिति" },
  "ks-token": { en: "Login token", hi: "लॉगिन टोकन" },
  "ks-user": { en: "Your account details (mobile, email, name)", hi: "आपके खाते की जानकारी (मोबाइल, ईमेल, नाम)" },
  "ks-lang": { en: "App language", hi: "ऐप की भाषा" },
  [VOICE_SETTINGS_KEY]: { en: "Voice settings", hi: "आवाज़ सेटिंग्स" },
  [TEXT_SIZE_KEY]: { en: "Text size", hi: "अक्षरों का आकार" },
  [UNITS_KEY]: { en: "Area unit", hi: "क्षेत्रफल की इकाई" },
  "ks-notifications": { en: "Notifications (saved copy)", hi: "सूचनाएँ (सेव की गई कॉपी)" },
  "kisansathi.weather.cache.v1": { en: "Weather forecast (saved copy)", hi: "मौसम पूर्वानुमान (सेव की गई कॉपी)" },
  "kisansathi.pest.cache.v1": { en: "Pest alerts (saved copy)", hi: "कीट चेतावनी (सेव की गई कॉपी)" },
  "ks-pending-signup": { en: "Unfinished sign-up", hi: "अधूरा साइन-अप" },
};

const strings = {
  en: {
    title: "Data & privacy",
    description:
      "Kisan Sathi keeps a little data in this browser so pages open fast and work with weak internet. Your farm records (expenses, scans, questions) are stored on the Kisan Sathi server under your account.",
    stored: "Stored on this device",
    empty: "Nothing is stored on this device yet.",
    catAuth: "Sign-in",
    catPrefs: "Settings",
    catCache: "Saved copies & other data",
    total: (size: string) => `Total: ${size}`,
    refresh: "Refresh list",
    clearCache: "Clear saved copies",
    clearCacheHint: "Frees space and fetches fresh data. You stay signed in and keep your settings.",
    resetPrefs: "Reset settings",
    resetPrefsHint: "Voice, text size and area unit go back to default. Language is kept.",
    signOut: "Sign out & clear everything",
    signOutHint: "Removes all Kisan Sathi data from this browser. Use this on a shared phone.",
    confirm: "Are you sure?",
    yes: "Yes, continue",
    cancel: "Cancel",
    clearedCache: (n: number) =>
      n === 0 ? "There was nothing to clear." : `Cleared ${n} saved item${n === 1 ? "" : "s"}. Pages will load fresh data.`,
    resetDone: "Settings reset to default.",
    privacyNote:
      "Crop photos you scan are sent to the Kisan Sathi server (and to Google Gemini when AI is on) only to diagnose the disease. Your district and state are used for weather, mandi prices and nearby alerts. Voice questions are typed into text by your browser before they are sent.",
  },
  hi: {
    title: "डेटा और गोपनीयता",
    description:
      "किसान साथी इस ब्राउज़र में थोड़ा डेटा रखता है ताकि पेज जल्दी खुलें और कमज़ोर इंटरनेट में भी चलें। आपके खेत के रिकॉर्ड (खर्च, स्कैन, सवाल) आपके खाते में किसान साथी सर्वर पर सुरक्षित रहते हैं।",
    stored: "इस डिवाइस पर सेव",
    empty: "इस डिवाइस पर अभी कुछ सेव नहीं है।",
    catAuth: "साइन-इन",
    catPrefs: "सेटिंग्स",
    catCache: "सेव की गई कॉपी और अन्य डेटा",
    total: (size: string) => `कुल: ${size}`,
    refresh: "सूची ताज़ा करें",
    clearCache: "सेव की गई कॉपी हटाएँ",
    clearCacheHint: "जगह खाली होती है और नया डेटा आता है। आप साइन-इन रहेंगे और सेटिंग्स बनी रहेंगी।",
    resetPrefs: "सेटिंग्स रीसेट करें",
    resetPrefsHint: "आवाज़, अक्षरों का आकार और क्षेत्रफल इकाई डिफ़ॉल्ट हो जाएँगे। भाषा वही रहेगी।",
    signOut: "साइन आउट करें और सब हटाएँ",
    signOutHint: "इस ब्राउज़र से किसान साथी का सारा डेटा हट जाएगा। साझा फ़ोन पर इसका उपयोग करें।",
    confirm: "क्या आप पक्का हैं?",
    yes: "हाँ, आगे बढ़ें",
    cancel: "रद्द करें",
    clearedCache: (n: number) =>
      n === 0 ? "हटाने के लिए कुछ नहीं था।" : `${n} सेव की गई चीज़ें हटाई गईं। पेज नया डेटा लोड करेंगे।`,
    resetDone: "सेटिंग्स डिफ़ॉल्ट पर लौट आईं।",
    privacyNote:
      "स्कैन की गई फसल की फ़ोटो सिर्फ़ रोग पहचानने के लिए किसान साथी सर्वर (और AI चालू होने पर Google Gemini) को भेजी जाती हैं। आपका ज़िला और राज्य मौसम, मंडी भाव और आस-पास की चेतावनियों के लिए इस्तेमाल होता है। आवाज़ वाले सवाल भेजने से पहले आपका ब्राउज़र उन्हें टेक्स्ट में बदलता है।",
  },
};

interface Entry {
  key: string;
  bytes: number;
  category: Category;
}

function categorize(key: string): Category {
  if (AUTH_KEYS.includes(key)) return "auth";
  if (PREF_KEYS.includes(key)) return "prefs";
  return "cache";
}

function readEntries(): Entry[] {
  const out: Entry[] = [];
  try {
    const ls = window.localStorage;
    for (let i = 0; i < ls.length; i += 1) {
      const key = ls.key(i);
      if (!key) continue;
      const value = ls.getItem(key) ?? "";
      // localStorage stores UTF-16, so ~2 bytes per character.
      out.push({ key, bytes: (key.length + value.length) * 2, category: categorize(key) });
    }
  } catch {
    /* storage disabled */
  }
  const order: Record<Category, number> = { auth: 0, prefs: 1, cache: 2 };
  return out.sort((a, b) => order[a.category] - order[b.category] || a.key.localeCompare(b.key));
}

function formatBytes(bytes: number, lang: Lang) {
  const nf = new Intl.NumberFormat(lang === "hi" ? "hi-IN" : "en-IN", { maximumFractionDigits: 1 });
  if (bytes < 1024) return `${nf.format(bytes)} B`;
  if (bytes < 1024 * 1024) return `${nf.format(bytes / 1024)} KB`;
  return `${nf.format(bytes / (1024 * 1024))} MB`;
}

type Pending = "cache" | "prefs" | "signout" | null;

export function DataSection() {
  const { lang } = useLanguage();
  const t = strings[lang];
  const router = useRouter();
  const { logout } = useAuth();
  const [entries, setEntries] = useState<Entry[]>([]);
  const [pending, setPending] = useState<Pending>(null);
  const [message, setMessage] = useState<string | null>(null);

  const refresh = useCallback(() => setEntries(readEntries()), []);

  useEffect(() => {
    refresh();
    window.addEventListener("storage", refresh);
    return () => window.removeEventListener("storage", refresh);
  }, [refresh]);

  const clearCache = () => {
    let removed = 0;
    for (const e of readEntries()) {
      if (e.category === "cache") {
        try {
          window.localStorage.removeItem(e.key);
          removed += 1;
        } catch {
          /* ignore */
        }
      }
    }
    setMessage(t.clearedCache(removed));
    refresh();
  };

  const resetPrefs = () => {
    stopSpeech();
    resetVoiceSettings();
    resetUnitPrefs();
    setTextSize("normal");
    setMessage(t.resetDone);
    refresh();
  };

  const signOutAll = () => {
    stopSpeech();
    try {
      window.localStorage.clear();
      window.sessionStorage.clear();
    } catch {
      /* ignore */
    }
    resetVoiceSettings();
    resetUnitPrefs();
    setTextSize("normal");
    logout();
    router.replace("/");
  };

  const run = (action: Exclude<Pending, null>) => {
    setPending(null);
    if (action === "cache") clearCache();
    else if (action === "prefs") resetPrefs();
    else signOutAll();
  };

  const groups: { cat: Category; label: string }[] = [
    { cat: "auth", label: t.catAuth },
    { cat: "prefs", label: t.catPrefs },
    { cat: "cache", label: t.catCache },
  ];
  const total = entries.reduce((sum, e) => sum + e.bytes, 0);

  const actions: {
    id: Exclude<Pending, null>;
    label: string;
    hint: string;
    icon: typeof Trash2;
    danger?: boolean;
  }[] = [
    { id: "cache", label: t.clearCache, hint: t.clearCacheHint, icon: Trash2 },
    { id: "prefs", label: t.resetPrefs, hint: t.resetPrefsHint, icon: RotateCcw },
    { id: "signout", label: t.signOut, hint: t.signOutHint, icon: LogOut, danger: true },
  ];

  return (
    <SettingsSection id="data" icon={Database} title={t.title} description={t.description}>
      <div className="rounded-2xl border border-slate-200">
        <div className="flex items-center justify-between gap-2 border-b border-slate-200 px-4 py-3">
          <p className="text-sm font-medium text-slate-800">
            {t.stored}{" "}
            <span className="text-xs font-normal text-slate-500">({t.total(formatBytes(total, lang))})</span>
          </p>
          <button
            type="button"
            onClick={refresh}
            aria-label={t.refresh}
            title={t.refresh}
            className="flex h-8 w-8 items-center justify-center rounded-full text-slate-500 hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
          >
            <RefreshCw className="h-4 w-4" aria-hidden />
          </button>
        </div>
        {entries.length === 0 ? (
          <p className="px-4 py-3 text-sm text-slate-500">{t.empty}</p>
        ) : (
          <div className="divide-y divide-slate-100">
            {groups.map(({ cat, label }) => {
              const items = entries.filter((e) => e.category === cat);
              if (items.length === 0) return null;
              return (
                <div key={cat} className="px-4 py-3">
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">{label}</p>
                  <ul className="mt-1.5 space-y-1">
                    {items.map((e) => (
                      <li key={e.key} className="flex items-center justify-between gap-3 text-sm">
                        <span className="min-w-0">
                          <span className="block truncate text-slate-700">{KNOWN[e.key]?.[lang] ?? e.key}</span>
                          <span className="block truncate font-mono text-[11px] text-slate-400">{e.key}</span>
                        </span>
                        <span className="shrink-0 text-xs text-slate-500">{formatBytes(e.bytes, lang)}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <div className="grid gap-3">
        {actions.map((a) => {
          const Icon = a.icon;
          const confirming = pending === a.id;
          return (
            <div
              key={a.id}
              className={cn(
                "flex flex-col gap-3 rounded-2xl border p-4 sm:flex-row sm:items-center sm:justify-between",
                a.danger ? "border-rose-200 bg-rose-50/40" : "border-slate-200",
              )}
            >
              <div className="min-w-0">
                <p className={cn("text-sm font-semibold", a.danger ? "text-rose-800" : "text-slate-800")}>
                  {a.label}
                </p>
                <p className="mt-0.5 text-xs leading-5 text-slate-500">{a.hint}</p>
              </div>
              {confirming ? (
                <div className="flex shrink-0 flex-wrap items-center gap-2" role="group" aria-label={t.confirm}>
                  <span className="text-xs font-semibold text-slate-700">{t.confirm}</span>
                  <Button
                    type="button"
                    onClick={() => run(a.id)}
                    className={cn("px-3 py-2", a.danger && "bg-rose-600 hover:bg-rose-700")}
                    autoFocus
                  >
                    {t.yes}
                  </Button>
                  <Button type="button" variant="ghost" className="px-3 py-2" onClick={() => setPending(null)}>
                    {t.cancel}
                  </Button>
                </div>
              ) : (
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => {
                    setMessage(null);
                    setPending(a.id);
                  }}
                  className={cn(
                    "shrink-0 px-3 py-2",
                    a.danger && "border-rose-200 text-rose-700 hover:bg-rose-50",
                  )}
                >
                  <Icon className="h-4 w-4" aria-hidden />
                  {a.label}
                </Button>
              )}
            </div>
          );
        })}
      </div>

      {message ? (
        <p role="status" className="rounded-2xl bg-emerald-50 px-4 py-2 text-sm text-emerald-800">
          {message}
        </p>
      ) : null}

      <p className="flex items-start gap-2 text-xs leading-5 text-slate-500">
        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" aria-hidden />
        {t.privacyNote}
      </p>
    </SettingsSection>
  );
}
