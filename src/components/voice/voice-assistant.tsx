"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Clock,
  Copy,
  Droplets,
  Leaf,
  Loader2,
  Mic,
  Bug,
  Send,
  Sparkles,
  Square,
  TrendingUp,
  Users,
  Volume2,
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
import { cn } from "@/lib/utils";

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

const TOPIC_STYLES: Record<string, { badge: string; dot: string }> = {
  Irrigation: { badge: "border-sky-200 bg-sky-50 text-sky-700", dot: "bg-sky-500" },
  Market: { badge: "border-amber-200 bg-amber-50 text-amber-700", dot: "bg-amber-500" },
  Disease: { badge: "border-rose-200 bg-rose-50 text-rose-700", dot: "bg-rose-500" },
  Fertilizer: { badge: "border-lime-200 bg-lime-50 text-lime-700", dot: "bg-lime-500" },
  Weather: { badge: "border-cyan-200 bg-cyan-50 text-cyan-700", dot: "bg-cyan-500" },
  Scheme: { badge: "border-violet-200 bg-violet-50 text-violet-700", dot: "bg-violet-500" },
  General: { badge: "border-slate-200 bg-slate-100 text-slate-700", dot: "bg-slate-400" },
};

function topicStyle(topic: string) {
  return TOPIC_STYLES[topic] ?? TOPIC_STYLES.General;
}

interface Turn {
  id: string;
  question: string;
  answer: string;
  steps: string[];
  topic: string;
  follow_up: string[];
  source: string;
}

const STARTERS = [
  {
    icon: Droplets,
    color: "text-sky-600",
    q: "मेरी गेहूं की फसल में पानी कब देना चाहिए?",
    label: "Irrigation timing",
  },
  {
    icon: TrendingUp,
    color: "text-amber-600",
    q: "आज मंडी में गेहूं का भाव क्या है?",
    label: "Mandi price today",
  },
  {
    icon: Bug,
    color: "text-rose-600",
    q: "मेरी फसल में यह बीमारी क्यों हो रही है?",
    label: "Crop disease help",
  },
  {
    icon: CloudSun,
    color: "text-cyan-600",
    q: "How much urea should I apply for wheat?",
    label: "Fertilizer dose",
  },
];

export function VoiceAssistant() {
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
  const [speakingId, setSpeakingId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [panelOpen, setPanelOpen] = useState(false);

  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const streamEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const hasChat = turns.length > 0 || asking;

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
    apiGetVoiceStatus().then((s) =>
      setAiOn(s.ai_enabled ?? s.groq_enabled ?? s.gemini_enabled ?? false),
    );
    refreshSidebars();
  }, [refreshSidebars]);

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
    if (typeof window !== "undefined" && window.speechSynthesis) {
      window.speechSynthesis.cancel();
    }
    setSpeakingId(null);
  }, []);

  const speak = useCallback(
    (message: string, lang: string, id: string) => {
      if (typeof window === "undefined" || !window.speechSynthesis) return;
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(message);
      utter.lang = lang === "hi" ? "hi-IN" : "en-IN";
      utter.onend = () => setSpeakingId(null);
      utter.onerror = () => setSpeakingId(null);
      setSpeakingId(id);
      window.speechSynthesis.speak(utter);
    },
    [],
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
        setError("Please sign in to use the assistant.");
        return;
      }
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
        };
        setTurns((prev) => [...prev, turn]);
        speak(res.answer, res.language, res.id);
        refreshSidebars();
      } catch (err) {
        setError(err instanceof Error ? err.message : "Could not get an answer.");
      } finally {
        setAsking(false);
      }
    },
    [asking, refreshSidebars, speak],
  );

  const toggleListening = useCallback(() => {
    const Ctor = getSpeechRecognition();
    if (!Ctor) return;
    if (listening) {
      recognitionRef.current?.stop();
      setListening(false);
      return;
    }
    const recognition = new Ctor();
    recognition.lang = "hi-IN";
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
  }, [listening, submit]);

  const newChat = useCallback(() => {
    stopSpeaking();
    setTurns([]);
    setError(null);
    setText("");
  }, [stopSpeaking]);

  const engineLabel = useMemo(() => {
    if (aiOn === null) return "";
    return aiOn ? "AI online" : "Offline mode";
  }, [aiOn]);

  return (
    <div className="mx-auto flex h-[calc(100vh-8.5rem)] max-w-6xl flex-col lg:h-[calc(100vh-6rem)]">
      {/* --- Header ------------------------------------------------------- */}
      <header className="flex items-center justify-between gap-3 border-b border-slate-200/70 pb-3">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-500 to-emerald-700 text-white shadow-glow">
            <Leaf className="h-5 w-5" />
          </span>
          <div>
            <h1 className="text-lg font-semibold text-slate-900">Kisan Sathi AI</h1>
            <div className="flex items-center gap-1.5 text-xs text-slate-500">
              <span
                className={cn(
                  "h-1.5 w-1.5 rounded-full",
                  aiOn ? "bg-emerald-500" : "bg-slate-300",
                )}
              />
              {engineLabel}
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {turns.length > 0 ? (
            <button
              type="button"
              onClick={newChat}
              className="rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
            >
              New chat
            </button>
          ) : null}
          <button
            type="button"
            onClick={() => setPanelOpen(true)}
            className="flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
          >
            <Clock className="h-3.5 w-3.5" />
            History
          </button>
        </div>
      </header>

      {/* --- Stream ------------------------------------------------------- */}
      <div className="scroll-slim flex-1 overflow-y-auto py-6">
        {!hasChat ? (
          <EmptyHero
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
                turn={turn}
                speaking={speakingId === turn.id}
                copied={copiedId === turn.id}
                onSpeak={() => speak(turn.answer, "hi", turn.id)}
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
        {error ? (
          <p className="mx-auto mb-2 max-w-3xl rounded-2xl border border-rose-200 bg-rose-50 px-4 py-2 text-sm text-rose-700">
            {error}
          </p>
        ) : null}
        <div className="mx-auto flex max-w-3xl items-end gap-2 rounded-[26px] border border-slate-200 bg-white p-2 shadow-soft focus-within:border-emerald-400 focus-within:shadow-glow">
          <button
            type="button"
            onClick={toggleListening}
            disabled={!speechSupported || asking}
            className={cn(
              "relative flex h-11 w-11 shrink-0 items-center justify-center rounded-full transition",
              listening
                ? "bg-rose-600 text-white"
                : "bg-emerald-50 text-emerald-700 hover:bg-emerald-100",
              (!speechSupported || asking) && "opacity-50",
            )}
            aria-label={listening ? "Stop listening" : "Speak"}
          >
            {listening ? (
              <>
                <span className="mic-ring absolute inset-0 rounded-full bg-rose-400/50" />
                <Square className="h-4 w-4" />
              </>
            ) : (
              <Mic className="h-5 w-5" />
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
            placeholder={
              listening ? "Listening…" : "Ask anything about your farm…"
            }
            className="scroll-slim max-h-40 flex-1 resize-none bg-transparent px-2 py-2.5 text-sm text-slate-800 outline-none placeholder:text-slate-400"
          />

          <button
            type="button"
            onClick={() => submit(text)}
            disabled={asking || !text.trim()}
            className={cn(
              "flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-white transition",
              text.trim() && !asking
                ? "bg-emerald-600 hover:bg-emerald-700"
                : "bg-slate-300",
            )}
            aria-label="Send"
          >
            {asking ? (
              <Loader2 className="h-5 w-5 animate-spin" />
            ) : (
              <Send className="h-5 w-5" />
            )}
          </button>
        </div>
        <p className="mx-auto mt-2 max-w-3xl text-center text-[11px] text-slate-400">
          {speechSupported
            ? "Speak in Hindi or English, or type. Answers are saved to your history."
            : "Type your question. Voice input isn't supported in this browser."}
        </p>
      </div>

      {/* --- Slide-in side panel ----------------------------------------- */}
      <SidePanel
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
  recent,
  nearby,
  onAsk,
  listening,
  speechSupported,
  onMic,
}: {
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
        className={cn(
          "relative mt-4 flex h-20 w-20 items-center justify-center rounded-full text-white shadow-glow transition",
          listening
            ? "bg-rose-600"
            : "bg-gradient-to-br from-emerald-500 to-emerald-700 hover:scale-105",
          !speechSupported && "opacity-60",
        )}
      >
        {listening ? (
          <span className="mic-ring absolute inset-0 rounded-full bg-rose-400/50" />
        ) : null}
        <Mic className="h-8 w-8" />
      </button>

      <h2 className="mt-6 text-2xl font-semibold text-slate-900 sm:text-3xl">
        What can I help with today?
      </h2>
      <p className="mt-2 max-w-md text-sm leading-6 text-slate-500">
        Ask about irrigation, mandi prices, crop disease, fertilizer, weather, or
        government schemes — in Hindi or English.
      </p>

      {/* Starter cards */}
      <div className="mt-8 grid w-full gap-3 sm:grid-cols-2">
        {STARTERS.map((s) => {
          const Icon = s.icon;
          return (
            <button
              key={s.q}
              type="button"
              onClick={() => onAsk(s.q)}
              className="group flex items-start gap-3 rounded-2xl border border-slate-200 bg-white p-4 text-left transition hover:-translate-y-0.5 hover:border-emerald-300 hover:shadow-soft"
            >
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-50 group-hover:bg-emerald-50">
                <Icon className={cn("h-5 w-5", s.color)} />
              </span>
              <span>
                <span className="block text-xs font-semibold uppercase tracking-wide text-slate-400">
                  {s.label}
                </span>
                <span className="mt-0.5 block text-sm text-slate-700">{s.q}</span>
              </span>
            </button>
          );
        })}
      </div>

      {/* Recent + nearby quick rows */}
      {recent.length > 0 ? (
        <div className="mt-8 w-full text-left">
          <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-slate-400">
            <Clock className="h-3.5 w-3.5" /> Your last 5 searches
          </p>
          <div className="mt-2 flex flex-wrap gap-2">
            {recent.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => onAsk(item.question)}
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
            <Users className="h-3.5 w-3.5" />
            {nearby.scope === "district" && nearby.location
              ? `Trending in ${nearby.location}`
              : nearby.scope === "state" && nearby.location
                ? `Trending across ${nearby.location}`
                : "Trending in the community"}
          </p>
          <div className="mt-2 flex flex-wrap gap-2">
            {nearby.topics.map((t) => (
              <button
                key={t.question}
                type="button"
                onClick={() => onAsk(t.question)}
                className="flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs text-emerald-800 transition hover:bg-emerald-100"
              >
                <TrendingUp className="h-3 w-3" />
                {t.question.length > 38
                  ? `${t.question.slice(0, 38)}…`
                  : t.question}
                <span className="rounded-full bg-white/70 px-1.5 text-[10px] font-semibold">
                  {t.count}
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
  turn,
  speaking,
  copied,
  onSpeak,
  onStop,
  onCopy,
  onFollowUp,
  asking,
}: {
  turn: Turn;
  speaking: boolean;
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
          <Sparkles className="h-4 w-4" />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <span
              className={cn(
                "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-medium",
                style.badge,
              )}
            >
              <span className={cn("h-1.5 w-1.5 rounded-full", style.dot)} />
              {turn.topic}
            </span>
            <span className="text-[11px] text-slate-400">
              {turn.source === "groq"
                ? "Groq"
                : turn.source === "gemini"
                  ? "Gemini"
                  : "Offline"}
            </span>
          </div>

          <p className="mt-2 whitespace-pre-line text-[15px] leading-7 text-slate-800">
            {turn.answer}
          </p>

          {turn.steps.length > 0 ? (
            <div className="mt-3 rounded-2xl border border-slate-200 bg-slate-50/70 p-3">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Action steps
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
          <div className="mt-3 flex items-center gap-1">
            <IconAction
              onClick={speaking ? onStop : onSpeak}
              label={speaking ? "Stop" : "Listen"}
              active={speaking}
            >
              {speaking ? (
                <Square className="h-3.5 w-3.5" />
              ) : (
                <Volume2 className="h-3.5 w-3.5" />
              )}
            </IconAction>
            <IconAction onClick={onCopy} label={copied ? "Copied!" : "Copy"}>
              <Copy className="h-3.5 w-3.5" />
            </IconAction>
          </div>

          {turn.follow_up.length > 0 ? (
            <div className="mt-4 border-t border-slate-100 pt-3">
              <p className="text-xs font-semibold text-slate-400">
                Related questions
              </p>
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
                    <Send className="h-3.5 w-3.5 shrink-0 text-slate-300" />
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
      className={cn(
        "flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-medium transition",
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
    <div className="flex gap-3 animate-answer-in">
      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-emerald-500 to-emerald-700 text-white">
        <Sparkles className="h-4 w-4" />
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
  open,
  onClose,
  recent,
  history,
  nearby,
  onAsk,
}: {
  open: boolean;
  onClose: () => void;
  recent: VoiceHistoryItem[];
  history: VoiceHistoryItem[];
  nearby: VoiceNearbyTrending | null;
  onAsk: (q: string) => void;
}) {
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
        aria-label="Close panel"
        onClick={onClose}
        className={cn(
          "absolute inset-0 bg-slate-950/40 transition-opacity duration-300",
          open ? "opacity-100" : "opacity-0",
        )}
      />
      <aside
        className={cn(
          "scroll-slim absolute right-0 top-0 h-full w-[88%] max-w-sm overflow-y-auto bg-white p-5 shadow-2xl transition-transform duration-300 ease-out",
          open ? "translate-x-0" : "translate-x-full",
        )}
      >
        <div className="flex items-center justify-between">
          <h3 className="text-base font-semibold text-slate-900">Activity</h3>
          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-full text-slate-500 hover:bg-slate-100"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Last 5 */}
        <section className="mt-5">
          <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-slate-400">
            <Clock className="h-3.5 w-3.5" /> Last 5 searches
          </p>
          {recent.length === 0 ? (
            <p className="mt-2 text-sm text-slate-400">Nothing yet.</p>
          ) : (
            <div className="mt-2 space-y-1.5">
              {recent.map((item) => (
                <PanelRow key={item.id} onClick={() => onAsk(item.question)} topic={item.topic}>
                  {item.question}
                </PanelRow>
              ))}
            </div>
          )}
        </section>

        {/* Nearby trending */}
        <section className="mt-6">
          <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-slate-400">
            <Users className="h-3.5 w-3.5" /> Farmers near you
          </p>
          {nearby && nearby.topics.length > 0 ? (
            <div className="mt-2 space-y-1.5">
              {nearby.topics.map((t) => (
                <button
                  key={t.question}
                  type="button"
                  onClick={() => onAsk(t.question)}
                  className="flex w-full items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-left text-sm text-slate-700 transition hover:border-emerald-300 hover:bg-emerald-50"
                >
                  <span className="line-clamp-1">{t.question}</span>
                  <span className="shrink-0 rounded-full bg-emerald-100 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-700">
                    {t.count}×
                  </span>
                </button>
              ))}
            </div>
          ) : (
            <p className="mt-2 text-sm text-slate-400">
              Popular topics will appear as more farmers ask.
            </p>
          )}
        </section>

        {/* Full history */}
        <section className="mt-6">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
            Full history
          </p>
          {history.length === 0 ? (
            <p className="mt-2 text-sm text-slate-400">No history yet.</p>
          ) : (
            <div className="mt-2 space-y-1.5">
              {history.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onAsk(item.question)}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-left transition hover:border-emerald-300 hover:bg-emerald-50"
                >
                  <p className="line-clamp-1 text-sm text-slate-700">
                    {item.question}
                  </p>
                  <p className="mt-0.5 text-[11px] text-slate-400">
                    {new Date(item.created_at).toLocaleString()}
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
}: {
  children: React.ReactNode;
  topic: string;
  onClick: () => void;
}) {
  const style = topicStyle(topic);
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex w-full items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-left text-sm text-slate-700 transition hover:border-emerald-300 hover:bg-emerald-50"
    >
      <span className={cn("h-2 w-2 shrink-0 rounded-full", style.dot)} />
      <span className="line-clamp-1">{children}</span>
    </button>
  );
}
