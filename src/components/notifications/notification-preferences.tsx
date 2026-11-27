"use client";

import { useEffect, useMemo, useState } from "react";
import {
  BellRing,
  ChevronDown,
  IndianRupee,
  Loader2,
  MonitorSmartphone,
  Moon,
  Plus,
  Save,
  SlidersHorizontal,
  Trash2,
} from "lucide-react";

import { Card } from "@/components/ui/card";
import { buttonStyles } from "@/components/ui/button";
import {
  apiGetNotificationPreferences,
  apiSaveNotificationPreferences,
  type NotificationPreferences,
  type PriceAlert,
  SERVER_NOTIFICATION_KINDS,
  type ServerNotificationKind,
} from "@/lib/notifications-client";
import { getToken } from "@/lib/use-auth";
import { useLanguage } from "@/lib/use-language";
import {
  browserNotificationsSupported,
  setServerPreferences,
  syncServerNotifications,
} from "@/lib/use-notifications";
import { cn } from "@/lib/utils";

const prefStrings = {
  en: {
    title: "Alert settings",
    subtitle: "Choose what Kisan Sathi should alert you about, and when to stay quiet.",
    show: "Show settings",
    hide: "Hide settings",
    loading: "Loading your settings…",
    loadError: "Could not load your settings.",
    retry: "Try again",
    signedOut: "Log in to manage alert settings.",
    kindsTitle: "Alert types",
    kindsHint: "Account updates are always delivered.",
    kinds: {
      weather: "Weather (rain, heat, frost)",
      pest: "Pest outbreaks nearby",
      price: "Price alerts",
      task: "Crop calendar tasks",
      irrigation: "Irrigation reminders",
      scheme: "Government schemes",
      community: "Community replies",
      system: "Account & app updates",
    } as Record<ServerNotificationKind, string>,
    priceTitle: "Price alerts",
    priceHint: "Get alerted when today's mandi price crosses your target (₹ per quintal).",
    crop: "Crop",
    above: "Alert above ₹",
    below: "Alert below ₹",
    addPrice: "Add price alert",
    removePrice: "Remove price alert",
    priceEmpty: "No price alerts yet.",
    priceNeedOne: "Set an above or below price for each crop.",
    priceOrder: "The 'below' price must be lower than the 'above' price.",
    quietTitle: "Quiet hours",
    quietHint: "No pop-ups or browser alerts in this window. Urgent alerts still come through.",
    quietOn: "Enable quiet hours",
    from: "From",
    to: "To",
    browserTitle: "Browser notifications",
    browserHint:
      "Show a system notification for warning and urgent alerts while Kisan Sathi is open in your browser.",
    browserEnable: "Enable browser notifications",
    browserOn: "Browser notifications are on",
    browserTurnOff: "Turn off",
    browserDenied:
      "Notifications are blocked for this site. Allow them in your browser's site settings, then try again.",
    browserUnsupported: "This browser does not support notifications.",
    save: "Save settings",
    saving: "Saving…",
    saved: "Settings saved",
    saveError: "Could not save. Please try again.",
  },
  hi: {
    title: "चेतावनी सेटिंग",
    subtitle: "चुनें कि किसान साथी किन बातों की चेतावनी दे, और कब शांत रहे।",
    show: "सेटिंग दिखाएँ",
    hide: "सेटिंग छिपाएँ",
    loading: "आपकी सेटिंग लोड हो रही है…",
    loadError: "सेटिंग लोड नहीं हो सकी।",
    retry: "फिर कोशिश करें",
    signedOut: "चेतावनी सेटिंग बदलने के लिए लॉग इन करें।",
    kindsTitle: "चेतावनी के प्रकार",
    kindsHint: "खाते से जुड़ी सूचनाएँ हमेशा मिलेंगी।",
    kinds: {
      weather: "मौसम (बारिश, लू, पाला)",
      pest: "पास में कीट प्रकोप",
      price: "भाव चेतावनी",
      task: "फसल कैलेंडर के काम",
      irrigation: "सिंचाई याद-दिलाना",
      scheme: "सरकारी योजनाएँ",
      community: "समुदाय के जवाब",
      system: "खाता व ऐप अपडेट",
    } as Record<ServerNotificationKind, string>,
    priceTitle: "भाव चेतावनी",
    priceHint: "जब आज का मंडी भाव आपके लक्ष्य को पार करे तब सूचना पाएँ (₹ प्रति क्विंटल)।",
    crop: "फसल",
    above: "₹ से ऊपर होने पर",
    below: "₹ से नीचे होने पर",
    addPrice: "भाव चेतावनी जोड़ें",
    removePrice: "भाव चेतावनी हटाएँ",
    priceEmpty: "अभी कोई भाव चेतावनी नहीं है।",
    priceNeedOne: "हर फसल के लिए ऊपर या नीचे का भाव भरें।",
    priceOrder: "'नीचे' वाला भाव 'ऊपर' वाले भाव से कम होना चाहिए।",
    quietTitle: "शांत समय",
    quietHint: "इस समय में कोई पॉप-अप या ब्राउज़र सूचना नहीं। ज़रूरी चेतावनियाँ फिर भी आएँगी।",
    quietOn: "शांत समय चालू करें",
    from: "से",
    to: "तक",
    browserTitle: "ब्राउज़र सूचनाएँ",
    browserHint:
      "जब किसान साथी ब्राउज़र में खुला हो, तब चेतावनी और ज़रूरी सूचनाओं के लिए सिस्टम सूचना दिखाएँ।",
    browserEnable: "ब्राउज़र सूचनाएँ चालू करें",
    browserOn: "ब्राउज़र सूचनाएँ चालू हैं",
    browserTurnOff: "बंद करें",
    browserDenied:
      "इस साइट के लिए सूचनाएँ बंद हैं। ब्राउज़र की साइट सेटिंग में अनुमति दें, फिर कोशिश करें।",
    browserUnsupported: "यह ब्राउज़र सूचनाएँ सपोर्ट नहीं करता।",
    save: "सेटिंग सहेजें",
    saving: "सहेजा जा रहा है…",
    saved: "सेटिंग सहेज दी गई",
    saveError: "सहेजा नहीं जा सका। फिर कोशिश करें।",
  },
} as const;

interface Draft {
  enabledKinds: ServerNotificationKind[];
  priceAlerts: { crop: string; above: string; below: string }[];
  quietOn: boolean;
  quietStart: string;
  quietEnd: string;
  browserEnabled: boolean;
}

function toDraft(p: NotificationPreferences): Draft {
  return {
    enabledKinds: p.enabledKinds,
    priceAlerts: p.priceAlerts.map((a) => ({
      crop: a.crop,
      above: a.above != null ? String(a.above) : "",
      below: a.below != null ? String(a.below) : "",
    })),
    quietOn: Boolean(p.quietStart && p.quietEnd),
    quietStart: p.quietStart ?? "22:00",
    quietEnd: p.quietEnd ?? "06:00",
    browserEnabled: p.browserEnabled,
  };
}

function parsePrice(value: string): number | null {
  const n = Number(value);
  return value.trim() !== "" && Number.isFinite(n) && n > 0 ? n : null;
}

type PermissionState = "default" | "granted" | "denied" | "unsupported";

function readPermission(): PermissionState {
  if (!browserNotificationsSupported()) return "unsupported";
  return window.Notification.permission as PermissionState;
}

/**
 * Collapsible preferences panel inside the notification centre: alert kinds,
 * price-threshold rows, quiet hours and the browser-notification opt-in. All
 * settings live on the server so they follow the farmer across devices.
 */
export function NotificationPreferencesPanel() {
  const { lang } = useLanguage();
  const t = prefStrings[lang];

  const [open, setOpen] = useState(false);
  const [status, setStatus] = useState<"idle" | "loading" | "ready" | "error" | "signed-out">(
    "idle",
  );
  const [prefs, setPrefs] = useState<NotificationPreferences | null>(null);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ tone: "ok" | "error"; text: string } | null>(null);
  const [permission, setPermission] = useState<PermissionState>("default");

  useEffect(() => setPermission(readPermission()), []);

  const load = async () => {
    const token = getToken();
    if (!token) {
      setStatus("signed-out");
      return;
    }
    setStatus("loading");
    try {
      const p = await apiGetNotificationPreferences(token);
      setPrefs(p);
      setDraft(toDraft(p));
      setServerPreferences(p);
      setStatus("ready");
    } catch {
      setStatus("error");
    }
  };

  useEffect(() => {
    if (open && status === "idle") void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const priceError = useMemo(() => {
    if (!draft) return null;
    for (const row of draft.priceAlerts) {
      const above = parsePrice(row.above);
      const below = parsePrice(row.below);
      if (above === null && below === null) return t.priceNeedOne;
      if (above !== null && below !== null && below >= above) return t.priceOrder;
    }
    return null;
  }, [draft, t]);

  const update = (patch: Partial<Draft>) => {
    setDraft((current) => (current ? { ...current, ...patch } : current));
    setMessage(null);
  };

  const toggleKind = (kind: ServerNotificationKind) => {
    if (!draft || kind === "system") return;
    const has = draft.enabledKinds.includes(kind);
    update({
      enabledKinds: has
        ? draft.enabledKinds.filter((k) => k !== kind)
        : [...draft.enabledKinds, kind],
    });
  };

  const save = async (override?: Partial<Draft>) => {
    const token = getToken();
    const next = draft ? { ...draft, ...override } : null;
    if (!token || !next) return;
    if (priceError) {
      setMessage({ tone: "error", text: priceError });
      return;
    }
    setSaving(true);
    setMessage(null);
    try {
      const priceAlerts: PriceAlert[] = next.priceAlerts
        .filter((row) => row.crop.trim())
        .map((row) => ({
          crop: row.crop.trim(),
          above: parsePrice(row.above),
          below: parsePrice(row.below),
        }));
      const saved = await apiSaveNotificationPreferences(token, {
        enabledKinds: Array.from(new Set<ServerNotificationKind>([...next.enabledKinds, "system"])),
        priceAlerts,
        quietStart: next.quietOn ? next.quietStart : null,
        quietEnd: next.quietOn ? next.quietEnd : null,
        browserEnabled: next.browserEnabled,
      });
      setPrefs(saved);
      setDraft(toDraft(saved));
      setServerPreferences(saved);
      setMessage({ tone: "ok", text: t.saved });
      // New price targets are checked on the next inbox load.
      void syncServerNotifications();
    } catch (error) {
      setMessage({
        tone: "error",
        text: error instanceof Error && error.message ? error.message : t.saveError,
      });
    } finally {
      setSaving(false);
    }
  };

  const enableBrowser = async () => {
    if (!browserNotificationsSupported()) {
      setPermission("unsupported");
      return;
    }
    let result: PermissionState = window.Notification.permission as PermissionState;
    if (result === "default") {
      try {
        result = (await window.Notification.requestPermission()) as PermissionState;
      } catch {
        result = "denied";
      }
    }
    setPermission(result);
    if (result === "granted") {
      update({ browserEnabled: true });
      await save({ browserEnabled: true });
    }
  };

  const disableBrowser = async () => {
    update({ browserEnabled: false });
    await save({ browserEnabled: false });
  };

  const crops = prefs?.priceCrops ?? [];

  return (
    <Card className="p-5 sm:p-6">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="flex w-full items-start justify-between gap-3 rounded-2xl text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
      >
        <span className="flex items-start gap-3">
          <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-700">
            <SlidersHorizontal className="h-5 w-5" aria-hidden />
          </span>
          <span>
            <span className="block text-base font-bold text-slate-900">{t.title}</span>
            <span className="mt-0.5 block text-sm leading-6 text-slate-600">{t.subtitle}</span>
          </span>
        </span>
        <span className="mt-1 inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-emerald-700">
          <span className="hidden sm:inline">{open ? t.hide : t.show}</span>
          <ChevronDown
            className={cn("h-4 w-4 transition-transform", open && "rotate-180")}
            aria-hidden
          />
        </span>
      </button>

      {open ? (
        <div className="mt-5 border-t border-slate-100 pt-5">
          {status === "loading" || status === "idle" ? (
            <p className="flex items-center gap-2 text-sm text-slate-500">
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
              {t.loading}
            </p>
          ) : status === "signed-out" ? (
            <p className="text-sm text-slate-600">{t.signedOut}</p>
          ) : status === "error" || !draft ? (
            <div className="flex flex-wrap items-center gap-3 text-sm text-rose-700">
              {t.loadError}
              <button
                type="button"
                onClick={() => void load()}
                className={buttonStyles("secondary", "px-3 py-1.5 text-xs")}
              >
                {t.retry}
              </button>
            </div>
          ) : (
            <div className="flex flex-col gap-6">
              {/* Kinds */}
              <section>
                <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900">
                  <BellRing className="h-4 w-4 text-emerald-600" aria-hidden />
                  {t.kindsTitle}
                </h3>
                <p className="mt-1 text-xs text-slate-500">{t.kindsHint}</p>
                <div className="mt-3 grid gap-2 sm:grid-cols-2">
                  {SERVER_NOTIFICATION_KINDS.map((kind) => {
                    const checked = kind === "system" || draft.enabledKinds.includes(kind);
                    return (
                      <label
                        key={kind}
                        className={cn(
                          "flex cursor-pointer items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-sm transition",
                          checked
                            ? "border-emerald-200 bg-emerald-50/50 text-slate-900"
                            : "border-slate-200 bg-white text-slate-500",
                          kind === "system" && "cursor-not-allowed opacity-80",
                        )}
                      >
                        <span className="font-medium">{t.kinds[kind]}</span>
                        <input
                          type="checkbox"
                          className="h-4 w-4 accent-emerald-600"
                          checked={checked}
                          disabled={kind === "system"}
                          onChange={() => toggleKind(kind)}
                        />
                      </label>
                    );
                  })}
                </div>
              </section>

              {/* Price alerts */}
              <section>
                <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900">
                  <IndianRupee className="h-4 w-4 text-emerald-600" aria-hidden />
                  {t.priceTitle}
                </h3>
                <p className="mt-1 text-xs text-slate-500">{t.priceHint}</p>
                <datalist id="ks-price-crops">
                  {crops.map((crop) => (
                    <option key={crop} value={crop} />
                  ))}
                </datalist>
                {draft.priceAlerts.length === 0 ? (
                  <p className="mt-3 rounded-2xl border border-dashed border-slate-200 bg-slate-50/60 px-4 py-3 text-sm text-slate-500">
                    {t.priceEmpty}
                  </p>
                ) : (
                  <ul className="mt-3 flex flex-col gap-2">
                    {draft.priceAlerts.map((row, index) => (
                      <li
                        key={index}
                        className="grid grid-cols-2 gap-2 rounded-2xl border border-slate-200 p-3 sm:grid-cols-[1.4fr_1fr_1fr_auto] sm:items-end"
                      >
                        <label className="col-span-2 text-xs font-semibold text-slate-600 sm:col-span-1">
                          {t.crop}
                          <input
                            list="ks-price-crops"
                            value={row.crop}
                            maxLength={60}
                            onChange={(e) => {
                              const priceAlerts = [...draft.priceAlerts];
                              priceAlerts[index] = { ...row, crop: e.target.value };
                              update({ priceAlerts });
                            }}
                            className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-normal text-slate-900 focus:border-emerald-400 focus:outline-none focus:ring-2 focus:ring-emerald-100"
                          />
                        </label>
                        <label className="text-xs font-semibold text-slate-600">
                          {t.above}
                          <input
                            type="number"
                            inputMode="numeric"
                            min={1}
                            value={row.above}
                            onChange={(e) => {
                              const priceAlerts = [...draft.priceAlerts];
                              priceAlerts[index] = { ...row, above: e.target.value };
                              update({ priceAlerts });
                            }}
                            className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-normal text-slate-900 focus:border-emerald-400 focus:outline-none focus:ring-2 focus:ring-emerald-100"
                          />
                        </label>
                        <label className="text-xs font-semibold text-slate-600">
                          {t.below}
                          <input
                            type="number"
                            inputMode="numeric"
                            min={1}
                            value={row.below}
                            onChange={(e) => {
                              const priceAlerts = [...draft.priceAlerts];
                              priceAlerts[index] = { ...row, below: e.target.value };
                              update({ priceAlerts });
                            }}
                            className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-normal text-slate-900 focus:border-emerald-400 focus:outline-none focus:ring-2 focus:ring-emerald-100"
                          />
                        </label>
                        <button
                          type="button"
                          onClick={() =>
                            update({
                              priceAlerts: draft.priceAlerts.filter((_, i) => i !== index),
                            })
                          }
                          aria-label={t.removePrice}
                          className="col-span-2 inline-flex h-10 items-center justify-center rounded-xl text-slate-400 transition hover:bg-rose-50 hover:text-rose-600 sm:col-span-1 sm:w-10"
                        >
                          <Trash2 className="h-4 w-4" aria-hidden />
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
                {draft.priceAlerts.length < 10 ? (
                  <button
                    type="button"
                    onClick={() =>
                      update({
                        priceAlerts: [
                          ...draft.priceAlerts,
                          { crop: crops[0] ?? "Wheat", above: "", below: "" },
                        ],
                      })
                    }
                    className={buttonStyles("ghost", "mt-2 px-3 py-2 text-xs text-emerald-700")}
                  >
                    <Plus className="h-4 w-4" aria-hidden />
                    {t.addPrice}
                  </button>
                ) : null}
              </section>

              {/* Quiet hours */}
              <section>
                <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900">
                  <Moon className="h-4 w-4 text-emerald-600" aria-hidden />
                  {t.quietTitle}
                </h3>
                <p className="mt-1 text-xs text-slate-500">{t.quietHint}</p>
                <label className="mt-3 inline-flex items-center gap-2 text-sm font-medium text-slate-700">
                  <input
                    type="checkbox"
                    className="h-4 w-4 accent-emerald-600"
                    checked={draft.quietOn}
                    onChange={(e) => update({ quietOn: e.target.checked })}
                  />
                  {t.quietOn}
                </label>
                {draft.quietOn ? (
                  <div className="mt-3 flex flex-wrap items-center gap-3">
                    <label className="text-xs font-semibold text-slate-600">
                      {t.from}
                      <input
                        type="time"
                        value={draft.quietStart}
                        onChange={(e) => update({ quietStart: e.target.value })}
                        className="ml-2 rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-emerald-400 focus:outline-none focus:ring-2 focus:ring-emerald-100"
                      />
                    </label>
                    <label className="text-xs font-semibold text-slate-600">
                      {t.to}
                      <input
                        type="time"
                        value={draft.quietEnd}
                        onChange={(e) => update({ quietEnd: e.target.value })}
                        className="ml-2 rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-emerald-400 focus:outline-none focus:ring-2 focus:ring-emerald-100"
                      />
                    </label>
                  </div>
                ) : null}
              </section>

              {/* Browser notifications */}
              <section>
                <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900">
                  <MonitorSmartphone className="h-4 w-4 text-emerald-600" aria-hidden />
                  {t.browserTitle}
                </h3>
                <p className="mt-1 text-xs text-slate-500">{t.browserHint}</p>
                <div className="mt-3 flex flex-wrap items-center gap-3">
                  {permission === "unsupported" ? (
                    <p className="text-sm text-slate-500">{t.browserUnsupported}</p>
                  ) : draft.browserEnabled && permission === "granted" ? (
                    <>
                      <span className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-800">
                        <BellRing className="h-3.5 w-3.5" aria-hidden />
                        {t.browserOn}
                      </span>
                      <button
                        type="button"
                        onClick={() => void disableBrowser()}
                        disabled={saving}
                        className={buttonStyles("ghost", "px-3 py-1.5 text-xs")}
                      >
                        {t.browserTurnOff}
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      onClick={() => void enableBrowser()}
                      disabled={saving || permission === "denied"}
                      className={buttonStyles("secondary", "px-4 py-2 text-xs")}
                    >
                      <BellRing className="h-4 w-4" aria-hidden />
                      {t.browserEnable}
                    </button>
                  )}
                </div>
                {permission === "denied" ? (
                  <p className="mt-2 text-xs text-rose-700">{t.browserDenied}</p>
                ) : null}
              </section>

              <div className="flex flex-wrap items-center gap-3 border-t border-slate-100 pt-4">
                <button
                  type="button"
                  onClick={() => void save()}
                  disabled={saving}
                  className={buttonStyles("primary", "px-5 py-2.5")}
                >
                  {saving ? (
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
                  ) : (
                    <Save className="h-4 w-4" aria-hidden />
                  )}
                  {saving ? t.saving : t.save}
                </button>
                {message ? (
                  <p
                    role="status"
                    className={cn(
                      "text-sm font-medium",
                      message.tone === "ok" ? "text-emerald-700" : "text-rose-700",
                    )}
                  >
                    {message.text}
                  </p>
                ) : priceError ? (
                  <p className="text-sm text-amber-700">{priceError}</p>
                ) : null}
              </div>
            </div>
          )}
        </div>
      ) : null}
    </Card>
  );
}
