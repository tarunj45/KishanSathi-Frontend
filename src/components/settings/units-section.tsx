"use client";

import { useEffect, useMemo, useState } from "react";
import { ArrowRightLeft, Ruler } from "lucide-react";

import { useFarmProfile } from "@/lib/use-farm-profile";
import { useLanguage } from "@/lib/use-language";
import { cn } from "@/lib/utils";
import {
  AREA_UNITS,
  BIGHA_STANDARDS,
  CUSTOM_BIGHA,
  SQ_M_PER_SQ_FT,
  bighaSqm,
  bighaStandardLabel,
  convertArea,
  formatArea,
  formatNumber,
  unitLabel,
  useAreaUnit,
  type AreaUnit,
} from "@/lib/units";

import { RadioCards, SettingsSection, selectClass } from "./settings-ui";

const strings = {
  en: {
    title: "Units",
    description: "Choose how land area is shown across the app.",
    areaUnit: "Land area unit",
    acreHint: "Used in revenue records and most schemes",
    hectareHint: "Official metric unit (1 ha = 2.47 acres)",
    bighaHint: "Local unit — size depends on your state",
    bighaSize: "Which bigha do you use?",
    bighaNote:
      "Bigha size differs between states and even villages. Check your patwari / land record if unsure, or enter your own size.",
    customSize: "Your bigha size (square metres)",
    oneBigha: "1 bigha",
    equals: "=",
    suggested: (state: string) => `Suggested for ${state}`,
    useSuggested: "Use this",
    converter: "Quick converter",
    amount: "Area",
    from: "From unit",
    yourFarm: "Your registered farm",
    yourFarmIs: (v: string) => `${v} in your preferred unit`,
    preview: "Preview",
  },
  hi: {
    title: "इकाइयाँ",
    description: "पूरे ऐप में ज़मीन का क्षेत्रफल किस इकाई में दिखे, यह चुनें।",
    areaUnit: "ज़मीन के क्षेत्रफल की इकाई",
    acreHint: "राजस्व रिकॉर्ड और ज़्यादातर योजनाओं में इस्तेमाल",
    hectareHint: "सरकारी मीट्रिक इकाई (1 हेक्टेयर = 2.47 एकड़)",
    bighaHint: "स्थानीय इकाई — माप आपके राज्य पर निर्भर",
    bighaSize: "आप कौन-सा बीघा इस्तेमाल करते हैं?",
    bighaNote:
      "बीघा का माप राज्यों और गाँवों में अलग-अलग होता है। पक्का न हो तो पटवारी / भू-अभिलेख देखें, या अपना माप डालें।",
    customSize: "आपके बीघा का माप (वर्ग मीटर)",
    oneBigha: "1 बीघा",
    equals: "=",
    suggested: (state: string) => `${state} के लिए सुझाव`,
    useSuggested: "यही लें",
    converter: "तुरंत बदलें",
    amount: "क्षेत्रफल",
    from: "किस इकाई से",
    yourFarm: "आपका दर्ज खेत",
    yourFarmIs: (v: string) => `आपकी पसंद की इकाई में ${v}`,
    preview: "झलक",
  },
};

/** Maps a profile state name to a bigha standard id. */
function suggestStandard(state: string | null | undefined): string | null {
  if (!state) return null;
  const s = state.toLowerCase();
  if (s.includes("rajasthan")) return "rj-pucca";
  if (s.includes("uttar pradesh") || s === "up") return "up";
  if (s.includes("uttarakhand")) return "uttarakhand";
  if (s.includes("bihar")) return "bihar";
  if (s.includes("jharkhand")) return "jharkhand";
  if (s.includes("madhya")) return "mp";
  if (s.includes("gujarat")) return "gujarat";
  if (s.includes("punjab")) return "punjab";
  if (s.includes("himachal")) return "himachal";
  if (s.includes("bengal")) return "wb";
  if (s.includes("assam")) return "assam";
  return null;
}

export function UnitsSection() {
  const { lang } = useLanguage();
  const t = strings[lang];
  const { prefs, update } = useAreaUnit();
  const { profile } = useFarmProfile();

  const [amount, setAmount] = useState("1");
  const [fromUnit, setFromUnit] = useState<AreaUnit>("acre");
  const [customDraft, setCustomDraft] = useState(String(Math.round(prefs.customBighaSqm)));

  useEffect(() => {
    setCustomDraft(String(Math.round(prefs.customBighaSqm)));
  }, [prefs.customBighaSqm]);

  const suggestion = suggestStandard(profile?.state);
  const bighaM2 = bighaSqm(prefs);
  const parsed = Number(amount.replace(",", "."));
  const valid = Number.isFinite(parsed) && parsed >= 0;

  const unitOptions = useMemo(
    () => [
      { value: "acre" as const, label: unitLabel("acre", lang, false), hint: t.acreHint },
      { value: "hectare" as const, label: unitLabel("hectare", lang, false), hint: t.hectareHint },
      { value: "bigha" as const, label: unitLabel("bigha", lang, false), hint: t.bighaHint },
    ],
    [lang, t],
  );

  return (
    <SettingsSection id="units" icon={Ruler} title={t.title} description={t.description}>
      <RadioCards
        name="area-unit"
        legend={t.areaUnit}
        value={prefs.unit}
        options={unitOptions}
        onChange={(v) => update({ unit: v })}
      />

      <div className="rounded-2xl border border-slate-200 p-4">
        <label htmlFor="bigha-standard" className="text-sm font-medium text-slate-800">
          {t.bighaSize}
        </label>
        <select
          id="bigha-standard"
          value={prefs.bighaStandard}
          onChange={(e) => update({ bighaStandard: e.target.value })}
          aria-describedby="bigha-note"
          className={cn(selectClass, "mt-2")}
        >
          {BIGHA_STANDARDS.map((b) => (
            <option key={b.id} value={b.id}>
              {b[lang]} — {formatNumber(b.sqft, lang, 0)} {lang === "hi" ? "वर्ग फ़ुट" : "sq ft"}
            </option>
          ))}
          <option value={CUSTOM_BIGHA}>{bighaStandardLabel(CUSTOM_BIGHA, lang)}</option>
        </select>

        {suggestion && suggestion !== prefs.bighaStandard && profile?.state ? (
          <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-slate-600">
            <span>
              {t.suggested(profile.state)}: <strong>{bighaStandardLabel(suggestion, lang)}</strong>
            </span>
            <button
              type="button"
              onClick={() => update({ bighaStandard: suggestion })}
              className="rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 font-semibold text-emerald-800 hover:bg-emerald-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
            >
              {t.useSuggested}
            </button>
          </div>
        ) : null}

        {prefs.bighaStandard === CUSTOM_BIGHA ? (
          <div className="mt-3">
            <label htmlFor="bigha-custom" className="text-sm font-medium text-slate-800">
              {t.customSize}
            </label>
            <input
              id="bigha-custom"
              type="number"
              inputMode="decimal"
              min={100}
              max={20000}
              step={1}
              value={customDraft}
              onChange={(e) => {
                setCustomDraft(e.target.value);
                const n = Number(e.target.value);
                if (Number.isFinite(n) && n >= 100 && n <= 20000) update({ customBighaSqm: n });
              }}
              className={cn(selectClass, "mt-2")}
            />
          </div>
        ) : null}

        <p className="mt-3 rounded-xl bg-slate-50 px-3 py-2 text-sm text-slate-700" aria-live="polite">
          <strong>{t.oneBigha}</strong> {t.equals}{" "}
          {formatNumber(bighaM2 / SQ_M_PER_SQ_FT, lang, 0)} {lang === "hi" ? "वर्ग फ़ुट" : "sq ft"} {t.equals}{" "}
          {formatArea(convertArea(1, "bigha", "acre", prefs), lang, { unit: "acre", prefs, decimals: 3 })}{" "}
          {t.equals}{" "}
          {formatNumber(convertArea(1, "bigha", "hectare", prefs), lang, 3)} {unitLabel("hectare", lang)}
        </p>
        <p id="bigha-note" className="mt-2 text-xs leading-5 text-slate-500">
          {t.bighaNote}
        </p>
      </div>

      <div className="rounded-2xl border border-slate-200 p-4">
        <p className="flex items-center gap-2 text-sm font-medium text-slate-800">
          <ArrowRightLeft className="h-4 w-4 text-emerald-600" aria-hidden />
          {t.converter}
        </p>
        <div className="mt-3 grid grid-cols-2 gap-2">
          <div>
            <label htmlFor="conv-amount" className="text-xs font-medium text-slate-600">
              {t.amount}
            </label>
            <input
              id="conv-amount"
              type="number"
              inputMode="decimal"
              min={0}
              step="any"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className={cn(selectClass, "mt-1")}
            />
          </div>
          <div>
            <label htmlFor="conv-from" className="text-xs font-medium text-slate-600">
              {t.from}
            </label>
            <select
              id="conv-from"
              value={fromUnit}
              onChange={(e) => setFromUnit(e.target.value as AreaUnit)}
              className={cn(selectClass, "mt-1")}
            >
              {AREA_UNITS.map((u) => (
                <option key={u} value={u}>
                  {unitLabel(u, lang)}
                </option>
              ))}
            </select>
          </div>
        </div>
        <ul className="mt-3 grid gap-2 sm:grid-cols-3" aria-live="polite">
          {AREA_UNITS.map((u) => (
            <li
              key={u}
              className={cn(
                "rounded-xl border px-3 py-2 text-sm",
                u === prefs.unit
                  ? "border-emerald-300 bg-emerald-50 text-emerald-900"
                  : "border-slate-200 bg-white text-slate-700",
              )}
            >
              {valid
                ? `${formatNumber(convertArea(parsed, fromUnit, u, prefs), lang, 3)} ${unitLabel(u, lang)}`
                : "—"}
            </li>
          ))}
        </ul>
      </div>

      {profile?.land_size_acres ? (
        <p className="rounded-2xl bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
          <strong>{t.yourFarm}:</strong>{" "}
          {formatArea(profile.land_size_acres, lang, { unit: "acre", prefs })} —{" "}
          {t.yourFarmIs(formatArea(profile.land_size_acres, lang, { prefs }))}
        </p>
      ) : null}
    </SettingsSection>
  );
}
