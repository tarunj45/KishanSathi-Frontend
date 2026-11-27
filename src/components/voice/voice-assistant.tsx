"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Clock,
  Copy,
  Droplets,
  Info,
  Leaf,
  Loader2,
  Mic,
  Bug,
  RotateCcw,
  Send,
  Settings2,
  Sparkles,
  Square,
  TrendingUp,
  Users,
  Volume2,
  VolumeX,
  CloudSun,
  X,
} from "lucide-react";

import {
  apiAskVoice,
  apiGetVoiceHistory,
  apiGetVoiceNearbyTrending,
  apiGetVoiceRecent,
  apiGetVoiceStatus,
  type VoiceAnswer,
  type VoiceHistoryItem,
  type VoiceNearbyTrending,
} from "@/lib/auth-client";
import { getToken } from "@/lib/use-auth";
import { useLanguage, type Lang } from "@/lib/use-language";
import { cn } from "@/lib/utils";
import {
  detectSpeechLang,
  isSpeechSynthesisSupported,
  resolveRecognitionLang,
  speakText,
  stopSpeech,
  useVoiceSettings,
  type SpeechLang,
} from "@/lib/voice-settings";

/* --- Web Speech API typings (not in the default TS DOM lib) --------------- */
interface SpeechRecognitionResultLike {
  0: { transcript: string };
}
interface SpeechRecognitionEventLike {
  results: ArrayLike<SpeechRecognitionResultLike>;
}
interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}
type SpeechRecognitionCtor = new () => SpeechRecognitionLike;

function getSpeechRecognition(): SpeechRecognitionCtor | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

/* --- Translations --------------------------------------------------------- */

const strings = {
  en: {
    title: "Kisan Sathi AI",
    aiOnline: "AI online",
    offlineMode: "Offline mode",
    newChat: "New chat",
    history: "History",
    signIn: "Please sign in to use the assistant.",
    askFailed: "Could not get an answer.",
    stopListening: "Stop listening",
    speak: "Speak",
    send: "Send",
    listening: "Listening…",
    placeholder: "Ask anything about your farm…",
    composerHintVoice: "Speak or type. Answers are saved to your history.",
    composerHintNoVoice: "Type your question. Voice input isn't supported in this browser.",
    micLang: { "hi-IN": "Mic: Hindi", "en-IN": "Mic: English" } as Record<SpeechLang, string>,
    autoSpeakOn: "Auto-read replies: on",
    autoSpeakOff: "Auto-read replies: off",
    voiceSettings: "Voice settings",
    heroTitle: "What can I help with today?",
    heroBody:
      "Ask about irrigation, mandi prices, crop disease, fertilizer, weather, or government schemes — in Hindi or English.",
    tapToSpeak: "Tap to speak your question",
    last5: "Your last 5 searches",
    trendingIn: (place: string) => `Trending in ${place}`,
    trendingAcross: (place: string) => `Trending across ${place}`,
    trendingCommunity: "Trending in the community",
    actionSteps: "Action steps",
    stepWord: "Step",
    listen: "Listen",
    stop: "Stop",
    replay: "Replay",
    copy: "Copy",
    copied: "Copied!",
    related: "Related questions",
    offline: "Offline",
    speakingNow: "Reading aloud…",
    noHindiVoice:
      "No Hindi voice is installed on this device, so Hindi replies may be read in a different voice or not at all. Install a Hindi text-to-speech voice in your phone or computer settings.",
    noEnglishVoice: "No English voice is installed on this device.",
    noSpeech: "Reading aloud isn't supported in this browser.",
    activity: "Activity",
    closePanel: "Close panel",
    last5Short: "Last 5 searches",
    nothingYet: "Nothing yet.",
    nearYou: "Farmers near you",
    popularLater: "Popular topics will appear as more farmers ask.",
    fullHistory: "Full history",
    noHistory: "No history yet.",
    askAgain: "Ask again",
    times: "times",
  },
  hi: {
    title: "किसान साथी AI",
    aiOnline: "AI चालू है",
    offlineMode: "ऑफ़लाइन मोड",
    newChat: "नई बातचीत",
    history: "इतिहास",
    signIn: "सहायक का उपयोग करने के लिए कृपया साइन इन करें।",
    askFailed: "जवाब नहीं मिल सका।",
    stopListening: "सुनना बंद करें",
    speak: "बोलें",
    send: "भेजें",
    listening: "सुन रहा हूँ…",
    placeholder: "अपनी खेती के बारे में कुछ भी पूछें…",
    composerHintVoice: "बोलें या लिखें। जवाब आपके इतिहास में सेव होते हैं।",
    composerHintNoVoice: "अपना सवाल लिखें। इस ब्राउज़र में आवाज़ से पूछने की सुविधा नहीं है।",
    micLang: { "hi-IN": "माइक: हिंदी", "en-IN": "माइक: अंग्रेज़ी" } as Record<SpeechLang, string>,
    autoSpeakOn: "जवाब अपने-आप सुनाएँ: चालू",
    autoSpeakOff: "जवाब अपने-आप सुनाएँ: बंद",
    voiceSettings: "आवाज़ सेटिंग्स",
    heroTitle: "आज मैं आपकी क्या मदद करूँ?",
    heroBody:
      "सिंचाई, मंडी भाव, फसल रोग, खाद, मौसम या सरकारी योजनाओं के बारे में पूछें — हिंदी या अंग्रेज़ी में।",
    tapToSpeak: "अपना सवाल बोलने के लिए दबाएँ",
    last5: "आपकी पिछली 5 खोजें",
    trendingIn: (place: string) => `${place} में चर्चा में`,
    trendingAcross: (place: string) => `पूरे ${place} में चर्चा में`,
    trendingCommunity: "किसान समुदाय में चर्चा में",
    actionSteps: "क्या करें",
    stepWord: "चरण",
    listen: "सुनें",
    stop: "रोकें",
    replay: "फिर से सुनें",
    copy: "कॉपी",
    copied: "कॉपी हो गया!",
    related: "मिलते-जुलते सवाल",
    offline: "ऑफ़लाइन",
    speakingNow: "पढ़कर सुना रहा हूँ…",
    noHindiVoice:
      "इस डिवाइस पर हिंदी आवाज़ इंस्टॉल नहीं है, इसलिए हिंदी जवाब किसी दूसरी आवाज़ में या बिल्कुल नहीं सुनाई दे सकते। फ़ोन या कंप्यूटर की सेटिंग्स में हिंदी टेक्स्ट-टू-स्पीच आवाज़ इंस्टॉल करें।",
    noEnglishVoice: "इस डिवाइस पर अंग्रेज़ी आवाज़ इंस्टॉल नहीं है।",
    noSpeech: "इस ब्राउज़र में पढ़कर सुनाने की सुविधा नहीं है।",
    activity: "गतिविधि",
    closePanel: "पैनल बंद करें",
    last5Short: "पिछली 5 खोजें",
    nothingYet: "अभी कुछ नहीं।",
    nearYou: "आपके आस-पास के किसान",
    popularLater: "जैसे-जैसे किसान सवाल पूछेंगे, लोकप्रिय विषय यहाँ दिखेंगे।",
    fullHistory: "पूरा इतिहास",
    noHistory: "अभी कोई इतिहास नहीं।",
    askAgain: "फिर से पूछें",
    times: "बार",
  },
};

type Strings = (typeof strings)["en"];

const TOPIC_STYLES: Record<string, { badge: string; dot: string }> = {
  Irrigation: { badge: "border-sky-200 bg-sky-50 text-sky-700", dot: "bg-sky-500" },
  Market: { badge: "border-amber-200 bg-amber-50 text-amber-700", dot: "bg-amber-500" },
  Disease: { badge: "border-rose-200 bg-rose-50 text-rose-700", dot: "bg-rose-500" },
  Fertilizer: { badge: "border-lime-200 bg-lime-50 text-lime-700", dot: "bg-lime-500" },
  Weather: { badge: "border-cyan-200 bg-cyan-50 text-cyan-700", dot: "bg-cyan-500" },
  Scheme: { badge: "border-violet-200 bg-violet-50 text-violet-700", dot: "bg-violet-500" },
  General: { badge: "border-slate-200 bg-slate-100 text-slate-700", dot: "bg-slate-400" },
};

const TOPIC_LABELS_HI: Record<string, string> = {
  Irrigation: "सिंचाई",
  Market: "मंडी",
  Disease: "रोग",
  Fertilizer: "खाद",
  Weather: "मौसम",
  Scheme: "योजना",
  General: "सामान्य",
};

function topicStyle(topic: string) {
  return TOPIC_STYLES[topic] ?? TOPIC_STYLES.General;
}

function topicLabel(topic: string, lang: Lang) {
  return lang === "hi" ? (TOPIC_LABELS_HI[topic] ?? topic) : topic;
}

interface Turn {
  id: string;
  question: string;
  answer: string;
  steps: string[];
  topic: string;
  follow_up: string[];
  source: string;
  /** Language the reply should be read in (detected from its script). */
  speechLang: SpeechLang;
}

const STARTERS = [
  {
    icon: Droplets,
    color: "text-sky-600",
    q: { en: "When should I irrigate my wheat crop?", hi: "मेरी गेहूं की फसल में पानी कब देना चाहिए?" },
    label: { en: "Irrigation timing", hi: "सिंचाई का समय" },
  },
  {
    icon: TrendingUp,
    color: "text-amber-600",
    q: { en: "What is the wheat price in the mandi today?", hi: "आज मंडी में गेहूं का भाव क्या है?" },
    label: { en: "Mandi price today", hi: "आज का मंडी भाव" },
  },
  {
    icon: Bug,
    color: "text-rose-600",
    q: { en: "Why is this disease appearing in my crop?", hi: "मेरी फसल में यह बीमारी क्यों हो रही है?" },
    label: { en: "Crop disease help", hi: "फसल रोग में मदद" },
  },
  {
    icon: CloudSun,
    color: "text-cyan-600",
    q: { en: "How much urea should I apply for wheat?", hi: "गेहूं में कितना यूरिया डालना चाहिए?" },
    label: { en: "Fertilizer dose", hi: "खाद की मात्रा" },
  },
];

/** Text read aloud for a turn: the answer followed by numbered steps. */
function speechTextFor(turn: Turn, t: Strings) {
  const stepWord = turn.speechLang === "hi-IN" ? strings.hi.stepWord : t.stepWord;
  const steps = turn.steps.map((s, i) => `${stepWord} ${i + 1}. ${s}`).join("\n");
  return steps ? `${turn.answer}\n${steps}` : turn.answer;
}

export function VoiceAssistant() {
  const { lang } = useLanguage();
  const t = strings[lang];
  const { settings: voiceSettings, update: updateVoiceSettings } = useVoiceSettings();

  const [text, setText] = useState("");
  const [listening, setListening] = useState(false);
  const [asking, setAsking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [turns, setTurns] = useState<Turn[]>([]);
  const [recent, setRecent] = useState<VoiceHistoryItem[]>([]);
  const [history, setHistory] = useState<VoiceHistoryItem[]>([]);
  const [nearby, setNearby] = useState<VoiceNearbyTrending | null>(null);
  const [aiOn, setAiOn] = useState<boolean | null>(null);
  const [speechSupported, setSpeechSupported] = useState(false);
  const [ttsSupported, setTtsSupported] = useState(true);
  const [speakingId, setSpeakingId] = useState<string | null>(null);
  const [spokenIds, setSpokenIds] = useState<Set<string>>(() => new Set());
  const [missingVoice, setMissingVoice] = useState<SpeechLang | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [panelOpen, setPanelOpen] = useState(false);

  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const streamEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  // Read the latest settings inside async callbacks without re-creating them.
  const autoSpeakRef = useRef(voiceSettings.autoSpeak);
  autoSpeakRef.current = voiceSettings.autoSpeak;

  const hasChat = turns.length > 0 || asking;
  const micLang = resolveRecognitionLang(voiceSettings.recognitionLang, lang);

  const refreshSidebars = useCallback(async () => {
    const token = getToken();
    if (!token) return;
    // Load each panel independently so one failing request (e.g. trending)
    // can't wipe out the others. Each result is applied on success only.
    const [r, h, n] = await Promise.allSettled([
      apiGetVoiceRecent(token, 5),
      apiGetVoiceHistory(token, 30),
      apiGetVoiceNearbyTrending(token, 6),
    ]);
    if (r.status === "fulfilled") setRecent(r.value);
    if (h.status === "fulfilled") setHistory(h.value);
    if (n.status === "fulfilled") setNearby(n.value);
  }, []);

  useEffect(() => {
    setSpeechSupported(getSpeechRecognition() !== null);
    setTtsSupported(isSpeechSynthesisSupported());
    apiGetVoiceStatus().then((s) =>
      setAiOn(s.ai_enabled ?? s.groq_enabled ?? s.gemini_enabled ?? false),
    );
    refreshSidebars();
  }, [refreshSidebars]);

  // Stop talking / listening when the user leaves the page (route change
  // unmounts this component; pagehide covers reloads and closing the tab).
  useEffect(() => {
    const onHide = () => stopSpeech();
    window.addEventListener("pagehide", onHide);
    return () => {
      window.removeEventListener("pagehide", onHide);
      stopSpeech();
      recognitionRef.current?.stop();
    };
  }, []);

  useEffect(() => {
    streamEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [turns, asking]);

  // Auto-grow the composer textarea.
  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 160)}px`;
  }, [text]);

  const stopSpeaking = useCallback(() => {
    stopSpeech();
    setSpeakingId(null);
  }, []);

  const speakTurn = useCallback(
    (turn: Turn) => {
      const result = speakText(speechTextFor(turn, t), {
        lang: turn.speechLang,
        onEnd: () => setSpeakingId((cur) => (cur === turn.id ? null : cur)),
      });
      if (!result.started) {
        setSpeakingId(null);
        return;
      }
      setSpeakingId(turn.id);
      setSpokenIds((prev) => (prev.has(turn.id) ? prev : new Set(prev).add(turn.id)));
      setMissingVoice(result.missingVoice ? result.lang : null);
    },
    [t],
  );

  const copyAnswer = useCallback((id: string, message: string) => {
    if (typeof navigator === "undefined" || !navigator.clipboard) return;
    navigator.clipboard.writeText(message).then(() => {
      setCopiedId(id);
      setTimeout(() => setCopiedId((cur) => (cur === id ? null : cur)), 1600);
    });
  }, []);

  const submit = useCallback(
    async (question: string) => {
      const q = question.trim();
      if (!q || asking) return;
      const token = getToken();
      if (!token) {
        setError(t.signIn);
        return;
      }
      stopSpeaking();
      setAsking(true);
      setError(null);
      setText("");
      try {
        const res: VoiceAnswer = await apiAskVoice(token, q);
        const turn: Turn = {
          id: res.id,
          question: res.question,
          answer: res.answer,
          steps: res.steps ?? [],
          topic: res.topic,
          follow_up: res.follow_up ?? [],
          source: res.source,
          speechLang: detectSpeechLang(
            res.answer,
            res.language === "hi" ? "hi-IN" : "en-IN",
          ),
        };
        setTurns((prev) => [...prev, turn]);
        if (autoSpeakRef.current) speakTurn(turn);
        refreshSidebars();
      } catch (err) {
        setError(err instanceof Error ? err.message : t.askFailed);
      } finally {
        setAsking(false);
      }
    },
    [asking, refreshSidebars, speakTurn, stopSpeaking, t],
  );

  const toggleListening = useCallback(() => {
    const Ctor = getSpeechRecognition();
    if (!Ctor) return;
    if (listening) {
      recognitionRef.current?.stop();
      setListening(false);
      return;
    }
    // Don't let the assistant's own voice get picked up by the mic.
    stopSpeaking();
    const recognition = new Ctor();
    recognition.lang = micLang;
    recognition.interimResults = false;
    recognition.continuous = false;
    recognition.onresult = (event) => {
      const transcript = event.results[0]?.[0]?.transcript ?? "";
      if (transcript) {
        setText(transcript);
        submit(transcript);
      }
    };
    recognition.onerror = () => setListening(false);
    recognition.onend = () => setListening(false);
    recognitionRef.current = recognition;
    setError(null);
    setListening(true);
    recognition.start();
  }, [listening, micLang, stopSpeaking, submit]);

  const newChat = useCallback(() => {
    stopSpeaking();
    setTurns([]);
    setSpokenIds(new Set());
    setError(null);
    setText("");
  }, [stopSpeaking]);

  const engineLabel = useMemo(() => {
    if (aiOn === null) return "";
    return aiOn ? t.aiOnline : t.offlineMode;
  }, [aiOn, t]);

  const toggleAutoSpeak = () => {
    if (voiceSettings.autoSpeak) stopSpeaking();
    updateVoiceSettings({ autoSpeak: !voiceSettings.autoSpeak });
  };

  return (
    <div className="mx-auto flex h-[calc(100vh-8.5rem)] max-w-6xl flex-col lg:h-[calc(100vh-6rem)]">
      {/* --- Header ------------------------------------------------------- */}
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200/70 pb-3">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-500 to-emerald-700 text-white shadow-glow">
            <Leaf className="h-5 w-5" aria-hidden />
          </span>
          <div>
            <h1 className="text-lg font-semibold text-slate-900">{t.title}</h1>
            <div className="flex items-center gap-1.5 text-xs text-slate-500" aria-live="polite">
              <span
                className={cn(
                  "h-1.5 w-1.5 rounded-full",
                  aiOn ? "bg-emerald-500" : "bg-slate-300",
                )}
                aria-hidden
              />
              {engineLabel}
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {ttsSupported ? (
            <button
              type="button"
              onClick={toggleAutoSpeak}
              aria-pressed={voiceSettings.autoSpeak}
              title={voiceSettings.autoSpeak ? t.autoSpeakOn : t.autoSpeakOff}
              aria-label={voiceSettings.autoSpeak ? t.autoSpeakOn : t.autoSpeakOff}
              className={cn(
                "flex h-8 w-8 items-center justify-center rounded-full border transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500",
                voiceSettings.autoSpeak
                  ? "border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                  : "border-slate-200 bg-white text-slate-500 hover:bg-slate-50",
              )}
            >
              {voiceSettings.autoSpeak ? (
                <Volume2 className="h-4 w-4" aria-hidden />
              ) : (
                <VolumeX className="h-4 w-4" aria-hidden />
              )}
            </button>
          ) : null}
          <Link
            href="/settings#voice"
            aria-label={t.voiceSettings}
            title={t.voiceSettings}
            className="flex h-8 w-8 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
          >
            <Settings2 className="h-4 w-4" aria-hidden />
          </Link>
          {turns.length > 0 ? (
            <button
              type="button"
              onClick={newChat}
              className="rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
            >
              {t.newChat}
            </button>
          ) : null}
          <button
            type="button"
            onClick={() => setPanelOpen(true)}
            className="flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
          >
            <Clock className="h-3.5 w-3.5" aria-hidden />
            {t.history}
          </button>
        </div>
      </header>

      {/* --- Stream ------------------------------------------------------- */}
      <div className="scroll-slim flex-1 overflow-y-auto py-6">
        {!hasChat ? (
          <EmptyHero
            t={t}
            lang={lang}
            recent={recent}
            nearby={nearby}
            onAsk={submit}
            listening={listening}
            speechSupported={speechSupported}
            onMic={toggleListening}
          />
        ) : (
          <div className="mx-auto flex max-w-3xl flex-col gap-8 px-1">
            {turns.map((turn) => (
              <TurnBlock
                key={turn.id}
                t={t}
                lang={lang}
                turn={turn}
                ttsSupported={ttsSupported}
                speaking={speakingId === turn.id}
                spoken={spokenIds.has(turn.id)}
                copied={copiedId === turn.id}
                onSpeak={() => speakTurn(turn)}
                onStop={stopSpeaking}
                onCopy={() => copyAnswer(turn.id, turn.answer)}
                onFollowUp={submit}
                asking={asking}
              />
            ))}
            {asking ? <Thinking /> : null}
            <div ref={streamEndRef} />
          </div>
        )}
      </div>

      {/* --- Composer ----------------------------------------------------- */}
      <div className="pt-2">
        {missingVoice ? (
          <div
            role="status"
            className="mx-auto mb-2 flex max-w-3xl items-start gap-2 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-2 text-xs leading-5 text-amber-800"
          >
            <Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
            <span className="flex-1">
              {missingVoice === "hi-IN" ? t.noHindiVoice : t.noEnglishVoice}{" "}
              <Link href="/settings#voice" className="font-semibold underline">
                {t.voiceSettings}
              </Link>
            </span>
            <button
              type="button"
              onClick={() => setMissingVoice(null)}
              aria-label={t.closePanel}
              className="rounded-full p-0.5 hover:bg-amber-100"
            >
              <X className="h-3.5 w-3.5" aria-hidden />
            </button>
          </div>
        ) : null}
        {error ? (
          <p
            role="alert"
            className="mx-auto mb-2 max-w-3xl rounded-2xl border border-rose-200 bg-rose-50 px-4 py-2 text-sm text-rose-700"
          >
            {error}
          </p>
        ) : null}
        <div className="mx-auto flex max-w-3xl items-end gap-2 rounded-[26px] border border-slate-200 bg-white p-2 shadow-soft focus-within:border-emerald-400 focus-within:shadow-glow">
          <button
            type="button"
            onClick={toggleListening}
            disabled={!speechSupported || asking}
            className={cn(
              "relative flex h-11 w-11 shrink-0 items-center justify-center rounded-full transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500",
              listening
                ? "bg-rose-600 text-white"
                : "bg-emerald-50 text-emerald-700 hover:bg-emerald-100",
              (!speechSupported || asking) && "opacity-50",
            )}
            aria-label={listening ? t.stopListening : `${t.speak} (${t.micLang[micLang]})`}
            aria-pressed={listening}
          >
            {listening ? (
              <>
                <span className="mic-ring absolute inset-0 rounded-full bg-rose-400/50" />
                <Square className="h-4 w-4" aria-hidden />
              </>
            ) : (
              <Mic className="h-5 w-5" aria-hidden />
            )}
          </button>

          <textarea
            ref={textareaRef}
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                submit(text);
              }
            }}
            rows={1}
            aria-label={t.placeholder}
            placeholder={listening ? t.listening : t.placeholder}
            className="scroll-slim max-h-40 flex-1 resize-none bg-transparent px-2 py-2.5 text-sm text-slate-800 outline-none placeholder:text-slate-400"
          />

          <button
            type="button"
            onClick={() => submit(text)}
            disabled={asking || !text.trim()}
            className={cn(
              "flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-white transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500",
              text.trim() && !asking
                ? "bg-emerald-600 hover:bg-emerald-700"
                : "bg-slate-300",
            )}
            aria-label={t.send}
          >
            {asking ? (
              <Loader2 className="h-5 w-5 animate-spin" aria-hidden />
            ) : (
              <Send className="h-5 w-5" aria-hidden />
            )}
          </button>
        </div>
        <p className="mx-auto mt-2 max-w-3xl text-center text-[11px] text-slate-400">
          {speechSupported ? (
            <>
              {t.composerHintVoice}{" "}
              <Link href="/settings#voice" className="font-medium text-emerald-700 hover:underline">
                {t.micLang[micLang]}
              </Link>
            </>
          ) : (
            t.composerHintNoVoice
          )}
          {!ttsSupported ? ` ${t.noSpeech}` : null}
        </p>
      </div>

      {/* --- Slide-in side panel ----------------------------------------- */}
      <SidePanel
        t={t}
        lang={lang}
        open={panelOpen}
        onClose={() => setPanelOpen(false)}
        recent={recent}
        history={history}
        nearby={nearby}
        onAsk={(q) => {
          setPanelOpen(false);
          submit(q);
        }}
      />
    </div>
  );
}

/* ------------------------------------------------------------------------- */
/* Empty state: centered hero, like a modern AI search landing.              */
/* ------------------------------------------------------------------------- */

function EmptyHero({
  t,
  lang,
  recent,
  nearby,
  onAsk,
  listening,
  speechSupported,
  onMic,
}: {
  t: Strings;
  lang: Lang;
  recent: VoiceHistoryItem[];
  nearby: VoiceNearbyTrending | null;
  onAsk: (q: string) => void;
  listening: boolean;
  speechSupported: boolean;
  onMic: () => void;
}) {
  return (
    <div className="mx-auto flex max-w-3xl flex-col items-center px-2 text-center animate-fade-up">
      <button
        type="button"
        onClick={onMic}
        disabled={!speechSupported}
        aria-label={listening ? t.stopListening : t.tapToSpeak}
        aria-pressed={listening}
        className={cn(
          "relative mt-4 flex h-20 w-20 items-center justify-center rounded-full text-white shadow-glow transition focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-emerald-300",
          listening
            ? "bg-rose-600"
            : "bg-gradient-to-br from-emerald-500 to-emerald-700 hover:scale-105",
          !speechSupported && "opacity-60",
        )}
      >
        {listening ? (
          <span className="mic-ring absolute inset-0 rounded-full bg-rose-400/50" />
        ) : null}
        <Mic className="h-8 w-8" aria-hidden />
      </button>

      <h2 className="mt-6 text-2xl font-semibold text-slate-900 sm:text-3xl">
        {t.heroTitle}
      </h2>
      <p className="mt-2 max-w-md text-sm leading-6 text-slate-500">{t.heroBody}</p>

      {/* Starter cards */}
      <div className="mt-8 grid w-full gap-3 sm:grid-cols-2">
        {STARTERS.map((s) => {
          const Icon = s.icon;
          return (
            <button
              key={s.q.en}
              type="button"
              onClick={() => onAsk(s.q[lang])}
              className="group flex items-start gap-3 rounded-2xl border border-slate-200 bg-white p-4 text-left transition hover:-translate-y-0.5 hover:border-emerald-300 hover:shadow-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
            >
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-50 group-hover:bg-emerald-50">
                <Icon className={cn("h-5 w-5", s.color)} aria-hidden />
              </span>
              <span>
                <span className="block text-xs font-semibold uppercase tracking-wide text-slate-400">
                  {s.label[lang]}
                </span>
                <span className="mt-0.5 block text-sm text-slate-700">{s.q[lang]}</span>
              </span>
            </button>
          );
        })}
      </div>

      {/* Recent + nearby quick rows */}
      {recent.length > 0 ? (
        <div className="mt-8 w-full text-left">
          <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-slate-400">
            <Clock className="h-3.5 w-3.5" aria-hidden /> {t.last5}
          </p>
          <div className="mt-2 flex flex-wrap gap-2">
            {recent.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => onAsk(item.question)}
                title={item.question}
                className="rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-700 transition hover:border-emerald-300 hover:bg-emerald-50"
              >
                {item.question.length > 42
                  ? `${item.question.slice(0, 42)}…`
                  : item.question}
              </button>
            ))}
          </div>
        </div>
      ) : null}

      {nearby && nearby.topics.length > 0 ? (
        <div className="mt-6 w-full text-left">
          <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-slate-400">
            <Users className="h-3.5 w-3.5" aria-hidden />
            {nearby.scope === "district" && nearby.location
              ? t.trendingIn(nearby.location)
              : nearby.scope === "state" && nearby.location
                ? t.trendingAcross(nearby.location)
                : t.trendingCommunity}
          </p>
          <div className="mt-2 flex flex-wrap gap-2">
            {nearby.topics.map((tp) => (
              <button
                key={tp.question}
                type="button"
                onClick={() => onAsk(tp.question)}
                title={tp.question}
                className="flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs text-emerald-800 transition hover:bg-emerald-100"
              >
                <TrendingUp className="h-3 w-3" aria-hidden />
                {tp.question.length > 38
                  ? `${tp.question.slice(0, 38)}…`
                  : tp.question}
                <span className="rounded-full bg-white/70 px-1.5 text-[10px] font-semibold">
                  {tp.count}
                </span>
              </button>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}

/* ------------------------------------------------------------------------- */
/* A single Q&A block in the conversation stream.                            */
/* ------------------------------------------------------------------------- */

function TurnBlock({
  t,
  lang,
  turn,
  ttsSupported,
  speaking,
  spoken,
  copied,
  onSpeak,
  onStop,
  onCopy,
  onFollowUp,
  asking,
}: {
  t: Strings;
  lang: Lang;
  turn: Turn;
  ttsSupported: boolean;
  speaking: boolean;
  spoken: boolean;
  copied: boolean;
  onSpeak: () => void;
  onStop: () => void;
  onCopy: () => void;
  onFollowUp: (q: string) => void;
  asking: boolean;
}) {
  const style = topicStyle(turn.topic);
  return (
    <div className="animate-answer-in">
      {/* Question */}
      <div className="flex justify-end">
        <div className="max-w-[85%] rounded-3xl rounded-br-md bg-emerald-600 px-4 py-2.5 text-sm leading-6 text-white shadow-sm">
          {turn.question}
        </div>
      </div>

      {/* Answer */}
      <div className="mt-4 flex gap-3">
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-emerald-500 to-emerald-700 text-white">
          <Sparkles className="h-4 w-4" aria-hidden />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <span
              className={cn(
                "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-medium",
                style.badge,
              )}
            >
              <span className={cn("h-1.5 w-1.5 rounded-full", style.dot)} aria-hidden />
              {topicLabel(turn.topic, lang)}
            </span>
            <span className="text-[11px] text-slate-400">
              {turn.source === "groq"
                ? "Groq"
                : turn.source === "gemini"
                  ? "Gemini"
                  : t.offline}
            </span>
            {speaking ? (
              <span className="flex items-center gap-1 text-[11px] font-medium text-emerald-700" aria-live="polite">
                <Volume2 className="h-3 w-3 animate-pulse" aria-hidden />
                {t.speakingNow}
              </span>
            ) : null}
          </div>

          <p
            lang={turn.speechLang === "hi-IN" ? "hi" : "en"}
            className="mt-2 whitespace-pre-line text-[15px] leading-7 text-slate-800"
          >
            {turn.answer}
          </p>

          {turn.steps.length > 0 ? (
            <div className="mt-3 rounded-2xl border border-slate-200 bg-slate-50/70 p-3">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                {t.actionSteps}
              </p>
              <ol className="mt-2 space-y-1.5">
                {turn.steps.map((step, i) => (
                  <li key={step} className="flex gap-2 text-sm text-slate-700">
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-[11px] font-bold text-emerald-700">
                      {i + 1}
                    </span>
                    <span className="leading-6">{step}</span>
                  </li>
                ))}
              </ol>
            </div>
          ) : null}

          {/* Actions */}
          <div className="mt-3 flex flex-wrap items-center gap-1">
            {ttsSupported ? (
              <>
                <IconAction
                  onClick={speaking ? onStop : onSpeak}
                  label={speaking ? t.stop : t.listen}
                  active={speaking}
                >
                  {speaking ? (
                    <Square className="h-3.5 w-3.5" aria-hidden />
                  ) : (
                    <Volume2 className="h-3.5 w-3.5" aria-hidden />
                  )}
                </IconAction>
                {speaking || spoken ? (
                  <IconAction onClick={onSpeak} label={t.replay}>
                    <RotateCcw className="h-3.5 w-3.5" aria-hidden />
                  </IconAction>
                ) : null}
              </>
            ) : null}
            <IconAction onClick={onCopy} label={copied ? t.copied : t.copy}>
              <Copy className="h-3.5 w-3.5" aria-hidden />
            </IconAction>
          </div>

          {turn.follow_up.length > 0 ? (
            <div className="mt-4 border-t border-slate-100 pt-3">
              <p className="text-xs font-semibold text-slate-400">{t.related}</p>
              <div className="mt-2 flex flex-col gap-1.5">
                {turn.follow_up.map((f) => (
                  <button
                    key={f}
                    type="button"
                    onClick={() => onFollowUp(f)}
                    disabled={asking}
                    className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-left text-sm text-slate-700 transition hover:border-emerald-300 hover:bg-emerald-50 disabled:opacity-60"
                  >
                    <span className="line-clamp-1">{f}</span>
                    <Send className="h-3.5 w-3.5 shrink-0 text-slate-300" aria-hidden />
                  </button>
                ))}
              </div>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}

function IconAction({
  children,
  label,
  onClick,
  active,
}: {
  children: React.ReactNode;
  label: string;
  onClick: () => void;
  active?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active === undefined ? undefined : active}
      className={cn(
        "flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500",
        active
          ? "bg-emerald-100 text-emerald-700"
          : "text-slate-500 hover:bg-slate-100 hover:text-slate-700",
      )}
    >
      {children}
      {label}
    </button>
  );
}

function Thinking() {
  return (
    <div className="flex gap-3 animate-answer-in" aria-busy="true">
      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-emerald-500 to-emerald-700 text-white">
        <Sparkles className="h-4 w-4" aria-hidden />
      </span>
      <div className="flex items-center gap-1.5 rounded-2xl bg-slate-100 px-4 py-3">
        <span className="typing-dot h-2 w-2 rounded-full bg-emerald-500" style={{ animationDelay: "0ms" }} />
        <span className="typing-dot h-2 w-2 rounded-full bg-emerald-500" style={{ animationDelay: "150ms" }} />
        <span className="typing-dot h-2 w-2 rounded-full bg-emerald-500" style={{ animationDelay: "300ms" }} />
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------------- */
/* Slide-in side panel: last 5, nearby trending, and full history.           */
/* ------------------------------------------------------------------------- */

function SidePanel({
  t,
  lang,
  open,
  onClose,
  recent,
  history,
  nearby,
  onAsk,
}: {
  t: Strings;
  lang: Lang;
  open: boolean;
  onClose: () => void;
  recent: VoiceHistoryItem[];
  history: VoiceHistoryItem[];
  nearby: VoiceNearbyTrending | null;
  onAsk: (q: string) => void;
}) {
  // Close with Escape while open.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  return (
    <div
      className={cn(
        "fixed inset-0 z-50",
        open ? "pointer-events-auto" : "pointer-events-none",
      )}
      aria-hidden={!open}
    >
      <button
        type="button"
        aria-label={t.closePanel}
        onClick={onClose}
        tabIndex={open ? 0 : -1}
        className={cn(
          "absolute inset-0 bg-slate-950/40 transition-opacity duration-300",
          open ? "opacity-100" : "opacity-0",
        )}
      />
      <aside
        role="dialog"
        aria-modal="true"
        aria-label={t.activity}
        className={cn(
          "scroll-slim absolute right-0 top-0 h-full w-[88%] max-w-sm overflow-y-auto bg-white p-5 shadow-2xl transition-transform duration-300 ease-out",
          open ? "translate-x-0" : "translate-x-full",
        )}
      >
        <div className="flex items-center justify-between">
          <h3 className="text-base font-semibold text-slate-900">{t.activity}</h3>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.closePanel}
            tabIndex={open ? 0 : -1}
            className="flex h-8 w-8 items-center justify-center rounded-full text-slate-500 hover:bg-slate-100"
          >
            <X className="h-4 w-4" aria-hidden />
          </button>
        </div>

        {/* Last 5 */}
        <section className="mt-5">
          <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-slate-400">
            <Clock className="h-3.5 w-3.5" aria-hidden /> {t.last5Short}
          </p>
          {recent.length === 0 ? (
            <p className="mt-2 text-sm text-slate-400">{t.nothingYet}</p>
          ) : (
            <div className="mt-2 space-y-1.5">
              {recent.map((item) => (
                <PanelRow
                  key={item.id}
                  onClick={() => onAsk(item.question)}
                  topic={item.topic}
                  tabIndex={open ? 0 : -1}
                >
                  {item.question}
                </PanelRow>
              ))}
            </div>
          )}
        </section>

        {/* Nearby trending */}
        <section className="mt-6">
          <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-slate-400">
            <Users className="h-3.5 w-3.5" aria-hidden /> {t.nearYou}
          </p>
          {nearby && nearby.topics.length > 0 ? (
            <div className="mt-2 space-y-1.5">
              {nearby.topics.map((tp) => (
                <button
                  key={tp.question}
                  type="button"
                  onClick={() => onAsk(tp.question)}
                  tabIndex={open ? 0 : -1}
                  className="flex w-full items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-left text-sm text-slate-700 transition hover:border-emerald-300 hover:bg-emerald-50"
                >
                  <span className="line-clamp-1">{tp.question}</span>
                  <span
                    className="shrink-0 rounded-full bg-emerald-100 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-700"
                    aria-label={`${tp.count} ${t.times}`}
                  >
                    {tp.count}×
                  </span>
                </button>
              ))}
            </div>
          ) : (
            <p className="mt-2 text-sm text-slate-400">{t.popularLater}</p>
          )}
        </section>

        {/* Full history */}
        <section className="mt-6">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
            {t.fullHistory}
          </p>
          {history.length === 0 ? (
            <p className="mt-2 text-sm text-slate-400">{t.noHistory}</p>
          ) : (
            <div className="mt-2 space-y-1.5">
              {history.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onAsk(item.question)}
                  tabIndex={open ? 0 : -1}
                  title={t.askAgain}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-left transition hover:border-emerald-300 hover:bg-emerald-50"
                >
                  <p className="line-clamp-1 text-sm text-slate-700">
                    {item.question}
                  </p>
                  <p className="mt-0.5 text-[11px] text-slate-400">
                    {new Date(item.created_at).toLocaleString(lang === "hi" ? "hi-IN" : "en-IN")}
                  </p>
                </button>
              ))}
            </div>
          )}
        </section>
      </aside>
    </div>
  );
}

function PanelRow({
  children,
  topic,
  onClick,
  tabIndex,
}: {
  children: React.ReactNode;
  topic: string;
  onClick: () => void;
  tabIndex?: number;
}) {
  const style = topicStyle(topic);
  return (
    <button
      type="button"
      onClick={onClick}
      tabIndex={tabIndex}
      className="flex w-full items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-left text-sm text-slate-700 transition hover:border-emerald-300 hover:bg-emerald-50"
    >
      <span className={cn("h-2 w-2 shrink-0 rounded-full", style.dot)} aria-hidden />
      <span className="line-clamp-1">{children}</span>
    </button>
  );
}
