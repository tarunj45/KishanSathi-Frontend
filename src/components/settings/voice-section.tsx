"use client";

import { useEffect, useMemo, useState } from "react";
import { AlertTriangle, ChevronDown, Mic, Play, RotateCcw, Square } from "lucide-react";

import { Button } from "@/components/ui/button";
import { useLanguage } from "@/lib/use-language";
import { cn } from "@/lib/utils";
import {
  PITCH_MAX,
  PITCH_MIN,
  RATE_MAX,
  RATE_MIN,
  VOICE_SAMPLES,
  isSpeechSynthesisSupported,
  pickVoice,
  speakText,
  stopSpeech,
  useSpeechVoices,
  useVoiceSettings,
  voicesForLang,
  type RecognitionLang,
  type SpeechLang,
} from "@/lib/voice-settings";

import { RadioCards, SettingsSection, Slider, Switch, selectClass } from "./settings-ui";

const strings = {
  en: {
    title: "Voice",
    description: "How the Voice Assistant listens to you and reads its answers aloud.",
    autoSpeak: "Read replies aloud automatically",
    autoSpeakHint: "When off, tap “Listen” on any answer to hear it.",
    rate: "Speaking speed",
    slow: "Slow",
    fast: "Fast",
    pitch: "Voice pitch",
    low: "Low",
    high: "High",
    micLang: "Microphone language",
    micAuto: "Automatic",
    micAutoHint: (l: string) => `Follows app language (now ${l})`,
    micHi: "Hindi",
    micHiHint: "hi-IN — best for Hindi and Hinglish",
    micEn: "English (India)",
    micEnHint: "en-IN — Indian English accent",
    hindiName: "Hindi",
    englishName: "English",
    voiceHi: "Voice for Hindi replies",
    voiceEn: "Voice for English replies",
    automatic: "Automatic (best available)",
    noVoices: "None installed",
    test: "Test voice",
    testHi: "Test Hindi",
    testEn: "Test English",
    stop: "Stop",
    usingVoice: (name: string) => `Will use: ${name}`,
    defaultVoice: "device default voice",
    missingHiTitle: "No Hindi voice on this device",
    missingHiBody:
      "Hindi answers may be read by an English voice or stay silent. To add one:",
    missingHiSteps: [
      "Android: Settings → System → Languages → Text-to-speech → Google → install Hindi (India).",
      "Windows: Settings → Time & language → Speech → Add voices → Hindi (India).",
      "iPhone: Settings → Accessibility → Spoken Content → Voices → Hindi.",
      "Then reload this page. Chrome and Edge also offer online Hindi voices.",
    ],
    available: "Available voices on this device",
    availableCount: (n: number) => `${n} voices`,
    colName: "Name",
    colLang: "Language",
    colType: "Type",
    local: "On device",
    online: "Online",
    default: "default",
    unsupported:
      "This browser cannot read text aloud. Try the latest Chrome or Edge, or Safari on iPhone.",
    loading: "Loading voices…",
    reset: "Reset voice settings",
    showAll: "Show all languages",
  },
  hi: {
    title: "आवाज़",
    description: "वॉइस असिस्टेंट आपकी बात कैसे सुने और जवाब कैसे पढ़कर सुनाए।",
    autoSpeak: "जवाब अपने-आप पढ़कर सुनाएँ",
    autoSpeakHint: "बंद होने पर किसी भी जवाब पर “सुनें” दबाकर सुन सकते हैं।",
    rate: "बोलने की गति",
    slow: "धीमी",
    fast: "तेज़",
    pitch: "आवाज़ की पिच",
    low: "भारी",
    high: "पतली",
    micLang: "माइक की भाषा",
    micAuto: "अपने-आप",
    micAutoHint: (l: string) => `ऐप की भाषा के अनुसार (अभी ${l})`,
    micHi: "हिंदी",
    micHiHint: "hi-IN — हिंदी और हिंग्लिश के लिए सबसे अच्छा",
    micEn: "अंग्रेज़ी (भारत)",
    micEnHint: "en-IN — भारतीय अंग्रेज़ी उच्चारण",
    hindiName: "हिंदी",
    englishName: "अंग्रेज़ी",
    voiceHi: "हिंदी जवाबों के लिए आवाज़",
    voiceEn: "अंग्रेज़ी जवाबों के लिए आवाज़",
    automatic: "अपने-आप (सबसे अच्छी उपलब्ध)",
    noVoices: "कोई इंस्टॉल नहीं",
    test: "आवाज़ जाँचें",
    testHi: "हिंदी जाँचें",
    testEn: "अंग्रेज़ी जाँचें",
    stop: "रोकें",
    usingVoice: (name: string) => `इस्तेमाल होगी: ${name}`,
    defaultVoice: "डिवाइस की डिफ़ॉल्ट आवाज़",
    missingHiTitle: "इस डिवाइस पर हिंदी आवाज़ नहीं है",
    missingHiBody:
      "हिंदी जवाब अंग्रेज़ी आवाज़ में पढ़े जा सकते हैं या सुनाई नहीं देंगे। हिंदी आवाज़ जोड़ने के लिए:",
    missingHiSteps: [
      "Android: सेटिंग्स → सिस्टम → भाषाएँ → टेक्स्ट-टू-स्पीच → Google → हिंदी (भारत) इंस्टॉल करें।",
      "Windows: सेटिंग्स → समय और भाषा → स्पीच → आवाज़ें जोड़ें → हिंदी (भारत)।",
      "iPhone: सेटिंग्स → एक्सेसिबिलिटी → स्पोकन कंटेंट → आवाज़ें → हिंदी।",
      "फिर यह पेज दोबारा खोलें। Chrome और Edge में ऑनलाइन हिंदी आवाज़ें भी मिलती हैं।",
    ],
    available: "इस डिवाइस पर उपलब्ध आवाज़ें",
    availableCount: (n: number) => `${n} आवाज़ें`,
    colName: "नाम",
    colLang: "भाषा",
    colType: "प्रकार",
    local: "डिवाइस पर",
    online: "ऑनलाइन",
    default: "डिफ़ॉल्ट",
    unsupported:
      "यह ब्राउज़र पढ़कर नहीं सुना सकता। नया Chrome या Edge, या iPhone पर Safari आज़माएँ।",
    loading: "आवाज़ें लोड हो रही हैं…",
    reset: "आवाज़ सेटिंग्स रीसेट करें",
    showAll: "सभी भाषाएँ दिखाएँ",
  },
};

export function VoiceSection() {
  const { lang } = useLanguage();
  const t = strings[lang];
  const { settings, update, reset } = useVoiceSettings();
  const { voices, supported } = useSpeechVoices();
  const [testing, setTesting] = useState<SpeechLang | null>(null);
  const [showAll, setShowAll] = useState(false);
  const [ttsAvailable, setTtsAvailable] = useState(true);

  useEffect(() => {
    setTtsAvailable(isSpeechSynthesisSupported());
    return () => stopSpeech();
  }, []);

  const hiVoices = useMemo(() => voicesForLang(voices, "hi-IN"), [voices]);
  const enVoices = useMemo(
    () =>
      [...voicesForLang(voices, "en-IN")].sort(
        (a, b) => Number(b.lang.endsWith("IN")) - Number(a.lang.endsWith("IN")),
      ),
    [voices],
  );
  const hiPick = pickVoice(voices, "hi-IN", settings.voiceHi);
  const enPick = pickVoice(voices, "en-IN", settings.voiceEn);

  const listed = useMemo(() => {
    const relevant = showAll
      ? voices
      : voices.filter((v) => /^(hi|en)/i.test(v.lang));
    return [...relevant].sort((a, b) => {
      const rank = (v: SpeechSynthesisVoice) =>
        /^hi/i.test(v.lang) ? 0 : /^en[-_]IN/i.test(v.lang) ? 1 : 2;
      return rank(a) - rank(b) || a.lang.localeCompare(b.lang) || a.name.localeCompare(b.name);
    });
  }, [voices, showAll]);

  const test = (which: SpeechLang) => {
    if (testing === which) {
      stopSpeech();
      setTesting(null);
      return;
    }
    const res = speakText(VOICE_SAMPLES[which], {
      lang: which,
      onEnd: () => setTesting((cur) => (cur === which ? null : cur)),
    });
    setTesting(res.started ? which : null);
  };

  const appLangName = lang === "hi" ? t.hindiName : t.englishName;
  const recOptions: { value: RecognitionLang; label: string; hint: string }[] = [
    { value: "auto", label: t.micAuto, hint: t.micAutoHint(appLangName) },
    { value: "hi-IN", label: t.micHi, hint: t.micHiHint },
    { value: "en-IN", label: t.micEn, hint: t.micEnHint },
  ];
  const fmt = (v: number) => `${v.toFixed(2).replace(/0$/, "")}×`;

  return (
    <SettingsSection id="voice" icon={Mic} title={t.title} description={t.description}>
      {!ttsAvailable ? (
        <p role="status" className="rounded-2xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">
          {t.unsupported}
        </p>
      ) : null}

      <Switch
        id="voice-autospeak"
        checked={settings.autoSpeak}
        onChange={(v) => {
          if (!v) stopSpeech();
          update({ autoSpeak: v });
        }}
        label={t.autoSpeak}
        description={t.autoSpeakHint}
      />

      <div className="grid gap-5 sm:grid-cols-2">
        <Slider
          id="voice-rate"
          label={t.rate}
          value={settings.rate}
          min={RATE_MIN}
          max={RATE_MAX}
          step={0.05}
          onChange={(v) => update({ rate: v })}
          format={fmt}
          minLabel={t.slow}
          maxLabel={t.fast}
        />
        <Slider
          id="voice-pitch"
          label={t.pitch}
          value={settings.pitch}
          min={PITCH_MIN}
          max={PITCH_MAX}
          step={0.05}
          onChange={(v) => update({ pitch: v })}
          format={fmt}
          minLabel={t.low}
          maxLabel={t.high}
        />
      </div>

      <RadioCards
        name="voice-mic-lang"
        legend={t.micLang}
        value={settings.recognitionLang}
        options={recOptions}
        onChange={(v) => update({ recognitionLang: v })}
      />

      <div className="grid gap-4 sm:grid-cols-2">
        <VoicePicker
          id="voice-hi"
          label={t.voiceHi}
          voices={hiVoices}
          value={settings.voiceHi}
          onChange={(v) => update({ voiceHi: v })}
          automatic={t.automatic}
          none={t.noVoices}
          using={t.usingVoice(hiPick.voice?.name ?? t.defaultVoice)}
          testLabel={testing === "hi-IN" ? t.stop : t.testHi}
          testing={testing === "hi-IN"}
          onTest={() => test("hi-IN")}
          disabled={!ttsAvailable}
        />
        <VoicePicker
          id="voice-en"
          label={t.voiceEn}
          voices={enVoices}
          value={settings.voiceEn}
          onChange={(v) => update({ voiceEn: v })}
          automatic={t.automatic}
          none={t.noVoices}
          using={t.usingVoice(enPick.voice?.name ?? t.defaultVoice)}
          testLabel={testing === "en-IN" ? t.stop : t.testEn}
          testing={testing === "en-IN"}
          onTest={() => test("en-IN")}
          disabled={!ttsAvailable}
        />
      </div>

      {supported && voices.length > 0 && hiPick.missing ? (
        <div role="status" className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
          <p className="flex items-center gap-2 font-semibold">
            <AlertTriangle className="h-4 w-4" aria-hidden />
            {t.missingHiTitle}
          </p>
          <p className="mt-1 text-amber-800">{t.missingHiBody}</p>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-xs leading-5 text-amber-800">
            {t.missingHiSteps.map((s) => (
              <li key={s}>{s}</li>
            ))}
          </ul>
        </div>
      ) : null}

      {ttsAvailable ? (
        <details className="group rounded-2xl border border-slate-200 bg-slate-50/60">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-2 rounded-2xl px-4 py-3 text-sm font-medium text-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500">
            <span>
              {t.available}{" "}
              <span className="text-xs font-normal text-slate-500">
                ({voices.length ? t.availableCount(voices.length) : t.loading})
              </span>
            </span>
            <ChevronDown className="h-4 w-4 transition group-open:rotate-180" aria-hidden />
          </summary>
          <div className="border-t border-slate-200 px-4 py-3">
            <label className="flex items-center gap-2 text-xs text-slate-600">
              <input
                type="checkbox"
                checked={showAll}
                onChange={(e) => setShowAll(e.target.checked)}
                className="h-4 w-4 accent-emerald-600"
              />
              {t.showAll}
            </label>
            <div className="scroll-slim mt-2 max-h-64 overflow-auto">
              <table className="w-full text-left text-xs">
                <thead className="sticky top-0 bg-slate-50 text-slate-500">
                  <tr>
                    <th scope="col" className="py-1.5 pr-2 font-semibold">{t.colName}</th>
                    <th scope="col" className="py-1.5 pr-2 font-semibold">{t.colLang}</th>
                    <th scope="col" className="py-1.5 font-semibold">{t.colType}</th>
                  </tr>
                </thead>
                <tbody>
                  {listed.map((v) => (
                    <tr
                      key={v.voiceURI}
                      className={cn(
                        "border-t border-slate-100",
                        /^hi/i.test(v.lang) && "bg-emerald-50/60",
                      )}
                    >
                      <td className="py-1.5 pr-2 text-slate-800">
                        {v.name}
                        {v.default ? (
                          <span className="ml-1 text-[10px] text-slate-400">({t.default})</span>
                        ) : null}
                      </td>
                      <td className="py-1.5 pr-2 font-mono text-slate-600">{v.lang}</td>
                      <td className="py-1.5 text-slate-600">{v.localService ? t.local : t.online}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </details>
      ) : null}

      <div>
        <Button
          type="button"
          variant="ghost"
          className="px-3 py-2"
          onClick={() => {
            stopSpeech();
            setTesting(null);
            reset();
          }}
        >
          <RotateCcw className="h-4 w-4" aria-hidden />
          {t.reset}
        </Button>
      </div>
    </SettingsSection>
  );
}

function VoicePicker({
  id,
  label,
  voices,
  value,
  onChange,
  automatic,
  none,
  using,
  testLabel,
  testing,
  onTest,
  disabled,
}: {
  id: string;
  label: string;
  voices: SpeechSynthesisVoice[];
  value: string | null;
  onChange: (v: string | null) => void;
  automatic: string;
  none: string;
  using: string;
  testLabel: string;
  testing: boolean;
  onTest: () => void;
  disabled: boolean;
}) {
  return (
    <div className="rounded-2xl border border-slate-200 p-3">
      <label htmlFor={id} className="text-sm font-medium text-slate-800">
        {label}
      </label>
      <select
        id={id}
        value={value ?? ""}
        onChange={(e) => onChange(e.target.value || null)}
        disabled={disabled}
        aria-describedby={`${id}-using`}
        className={cn(selectClass, "mt-2")}
      >
        <option value="">{voices.length ? automatic : `${automatic} — ${none}`}</option>
        {voices.map((v) => (
          <option key={v.voiceURI} value={v.voiceURI}>
            {v.name} ({v.lang})
          </option>
        ))}
      </select>
      <p id={`${id}-using`} className="mt-1.5 truncate text-xs text-slate-500">
        {using}
      </p>
      <Button
        type="button"
        variant="secondary"
        onClick={onTest}
        disabled={disabled}
        aria-pressed={testing}
        className="mt-2 w-full px-3 py-2"
      >
        {testing ? <Square className="h-4 w-4" aria-hidden /> : <Play className="h-4 w-4" aria-hidden />}
        {testLabel}
      </Button>
    </div>
  );
}
