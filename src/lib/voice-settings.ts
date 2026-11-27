"use client";

import { useCallback, useEffect, useState, useSyncExternalStore } from "react";

import type { Lang } from "@/lib/use-language";

/* ------------------------------------------------------------------------- */
/* Voice settings store                                                      */
/*                                                                           */
/* Shared, localStorage-backed settings for text-to-speech and speech        */
/* recognition. Same pattern as `use-language.ts`: a module-level value +    */
/* `useSyncExternalStore`, so the Settings screen and the Voice Assistant    */
/* always see the same values without a context provider.                    */
/* ------------------------------------------------------------------------- */

export type RecognitionLang = "auto" | "hi-IN" | "en-IN";
export type SpeechLang = "hi-IN" | "en-IN";

export interface VoiceSettings {
  /** Read every new assistant reply aloud automatically. */
  autoSpeak: boolean;
  /** Speech rate, 0.5 (slow) .. 1.5 (fast). */
  rate: number;
  /** Voice pitch, 0.5 (low) .. 1.5 (high). */
  pitch: number;
  /** Preferred installed voice (voiceURI) for Hindi replies; null = automatic. */
  voiceHi: string | null;
  /** Preferred installed voice (voiceURI) for English replies; null = automatic. */
  voiceEn: string | null;
  /** Microphone language. "auto" follows the app language. */
  recognitionLang: RecognitionLang;
}

export const VOICE_SETTINGS_KEY = "ks-voice-settings";

export const DEFAULT_VOICE_SETTINGS: VoiceSettings = {
  autoSpeak: true,
  rate: 1,
  pitch: 1,
  voiceHi: null,
  voiceEn: null,
  recognitionLang: "auto",
};

export const RATE_MIN = 0.5;
export const RATE_MAX = 1.5;
export const PITCH_MIN = 0.5;
export const PITCH_MAX = 1.5;

function clamp(value: unknown, min: number, max: number, fallback: number) {
  const n = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, n));
}

function sanitize(raw: unknown): VoiceSettings {
  const obj = (raw && typeof raw === "object" ? raw : {}) as Partial<VoiceSettings>;
  const rec = obj.recognitionLang;
  return {
    autoSpeak:
      typeof obj.autoSpeak === "boolean" ? obj.autoSpeak : DEFAULT_VOICE_SETTINGS.autoSpeak,
    rate: clamp(obj.rate, RATE_MIN, RATE_MAX, DEFAULT_VOICE_SETTINGS.rate),
    pitch: clamp(obj.pitch, PITCH_MIN, PITCH_MAX, DEFAULT_VOICE_SETTINGS.pitch),
    voiceHi: typeof obj.voiceHi === "string" && obj.voiceHi ? obj.voiceHi : null,
    voiceEn: typeof obj.voiceEn === "string" && obj.voiceEn ? obj.voiceEn : null,
    recognitionLang: rec === "hi-IN" || rec === "en-IN" || rec === "auto" ? rec : "auto",
  };
}

function readInitial(): VoiceSettings {
  if (typeof window === "undefined") return DEFAULT_VOICE_SETTINGS;
  try {
    const raw = window.localStorage.getItem(VOICE_SETTINGS_KEY);
    return raw ? sanitize(JSON.parse(raw)) : DEFAULT_VOICE_SETTINGS;
  } catch {
    return DEFAULT_VOICE_SETTINGS;
  }
}

let current: VoiceSettings = DEFAULT_VOICE_SETTINGS;
const listeners = new Set<() => void>();

if (typeof window !== "undefined") {
  current = readInitial();
  window.addEventListener("storage", (event) => {
    if (event.key === VOICE_SETTINGS_KEY) {
      current = readInitial();
      listeners.forEach((l) => l());
    }
  });
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

const getSnapshot = () => current;
const getServerSnapshot = () => DEFAULT_VOICE_SETTINGS;

export function getVoiceSettings(): VoiceSettings {
  return current;
}

export function setVoiceSettings(patch: Partial<VoiceSettings>) {
  current = sanitize({ ...current, ...patch });
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(VOICE_SETTINGS_KEY, JSON.stringify(current));
    } catch {
      /* storage full or disabled: keep the in-memory value */
    }
  }
  listeners.forEach((l) => l());
}

export function resetVoiceSettings() {
  current = DEFAULT_VOICE_SETTINGS;
  if (typeof window !== "undefined") {
    try {
      window.localStorage.removeItem(VOICE_SETTINGS_KEY);
    } catch {
      /* ignore */
    }
  }
  listeners.forEach((l) => l());
}

/** Reactive voice settings shared across the app. */
export function useVoiceSettings() {
  const settings = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const update = useCallback((patch: Partial<VoiceSettings>) => setVoiceSettings(patch), []);
  const reset = useCallback(() => resetVoiceSettings(), []);
  return { settings, update, reset };
}

/** Resolves the microphone language ("auto" follows the app language). */
export function resolveRecognitionLang(setting: RecognitionLang, appLang: Lang): SpeechLang {
  if (setting === "auto") return appLang === "hi" ? "hi-IN" : "en-IN";
  return setting;
}

/* ------------------------------------------------------------------------- */
/* Text preparation                                                          */
/* ------------------------------------------------------------------------- */

const DEVANAGARI = /[ऀ-ॿ]/g;
const LATIN = /[A-Za-z]/g;
// Built with the RegExp constructor because the TS target predates the
// unicode ("u") flag in regex literals; every supported browser handles it.
const EMOJI_RE = new RegExp("\\p{Extended_Pictographic}", "gu");
const EMOJI_EXTRAS_RE = new RegExp(
  "[\\u{1F1E6}-\\u{1F1FF}\\u{1F3FB}-\\u{1F3FF}\\uFE0F\\u200D\\u20E3]",
  "gu",
);

/** Guesses the speech language of a text: mostly Devanagari -> hi-IN. */
export function detectSpeechLang(text: string, fallback: SpeechLang = "en-IN"): SpeechLang {
  const hi = (text.match(DEVANAGARI) ?? []).length;
  const en = (text.match(LATIN) ?? []).length;
  if (hi === 0 && en === 0) return fallback;
  // Hindi replies often contain a few English crop / brand words, so a modest
  // share of Devanagari letters is enough to call it Hindi.
  return hi / (hi + en) >= 0.3 ? "hi-IN" : "en-IN";
}

/**
 * Removes markdown syntax, URLs and emojis so the speech engine reads the
 * words, not the symbols ("asterisk asterisk ...").
 */
export function cleanForSpeech(text: string): string {
  return (
    text
      // fenced / inline code
      .replace(/```[\s\S]*?```/g, " ")
      .replace(/`([^`]*)`/g, "$1")
      // images and links: keep the visible text
      .replace(/!\[([^\]]*)\]\([^)]*\)/g, "$1")
      .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
      // bare URLs
      .replace(/https?:\/\/\S+/g, " ")
      // headings, block quotes, list bullets at line start
      .replace(/^\s{0,3}#{1,6}\s+/gm, "")
      .replace(/^\s*>\s?/gm, "")
      .replace(/^\s*[-*+•]\s+/gm, "")
      // bold / italic / strike markers
      .replace(/(\*\*|__)(.*?)\1/g, "$2")
      .replace(/(\*|_)(\S(?:.*?\S)?)\1/g, "$2")
      .replace(/~~(.*?)~~/g, "$1")
      // table pipes and horizontal rules
      .replace(/^\s*[-=_*]{3,}\s*$/gm, " ")
      .replace(/\|/g, ", ")
      // emojis, pictographs, variation selectors, zero-width joiners
      .replace(EMOJI_RE, "")
      .replace(EMOJI_EXTRAS_RE, "")
      // leftover stray symbols
      .replace(/[*#_~^<>{}[\]]/g, " ")
      .replace(/[ \t]+/g, " ")
      .replace(/\s*\n\s*/g, "\n")
      .trim()
  );
}

/**
 * Splits text into chunks of at most `maxLen` characters on sentence
 * boundaries (".", "?", "!", Hindi danda "।"), then on commas / spaces.
 * Chrome silently stops long utterances after ~15 seconds, so speaking short
 * chunks one after another keeps long answers playing to the end.
 */
export function chunkForSpeech(text: string, maxLen = 180): string[] {
  const sentences = text
    .split(/(?<=[.!?।॥])\s+|\n+/)
    .map((s) => s.trim())
    .filter(Boolean);

  const chunks: string[] = [];
  let buf = "";
  const pushPiece = (piece: string) => {
    if (!buf) buf = piece;
    else if (buf.length + 1 + piece.length <= maxLen) buf = `${buf} ${piece}`;
    else {
      chunks.push(buf);
      buf = piece;
    }
  };

  for (const sentence of sentences) {
    if (sentence.length <= maxLen) {
      pushPiece(sentence);
      continue;
    }
    // Over-long sentence: break on commas first, then on words.
    const parts = sentence.split(/(?<=[,;:])\s+/);
    for (const part of parts) {
      if (part.length <= maxLen) {
        pushPiece(part);
        continue;
      }
      let line = "";
      for (const word of part.split(/\s+/)) {
        if (line && line.length + 1 + word.length > maxLen) {
          pushPiece(line);
          line = word;
        } else {
          line = line ? `${line} ${word}` : word;
        }
      }
      if (line) pushPiece(line);
    }
  }
  if (buf) chunks.push(buf);
  return chunks;
}

/* ------------------------------------------------------------------------- */
/* Voices                                                                    */
/* ------------------------------------------------------------------------- */

export function isSpeechSynthesisSupported(): boolean {
  return typeof window !== "undefined" && "speechSynthesis" in window;
}

function normLang(lang: string) {
  return lang.replace("_", "-").toLowerCase();
}

/** Installed voices whose language matches `lang` (e.g. "hi-IN" -> hi-*). */
export function voicesForLang(voices: SpeechSynthesisVoice[], lang: SpeechLang) {
  const prefix = lang.slice(0, 2);
  return voices.filter((v) => normLang(v.lang).startsWith(prefix));
}

export interface VoicePick {
  voice: SpeechSynthesisVoice | null;
  /** True when no installed voice speaks the requested language. */
  missing: boolean;
}

/**
 * Picks the best installed voice for `lang`: the user's preferred voice if it
 * is still installed, else an exact locale match (hi-IN / en-IN), else any
 * voice of the same language. English falls back to any English voice.
 */
export function pickVoice(
  voices: SpeechSynthesisVoice[],
  lang: SpeechLang,
  preferredURI: string | null,
): VoicePick {
  if (preferredURI) {
    const preferred = voices.find((v) => v.voiceURI === preferredURI);
    if (preferred) return { voice: preferred, missing: false };
  }
  const wanted = normLang(lang);
  const sameLang = voicesForLang(voices, lang);
  const exact = sameLang.filter((v) => normLang(v.lang) === wanted);
  const ranked = (list: SpeechSynthesisVoice[]) =>
    // Prefer natural / Google voices, then local ones.
    [...list].sort((a, b) => score(b) - score(a))[0] ?? null;
  const voice = ranked(exact) ?? ranked(sameLang);
  return { voice, missing: voice === null };
}

function score(v: SpeechSynthesisVoice) {
  let s = 0;
  if (/google|natural|neural|online/i.test(v.name)) s += 2;
  if (v.localService) s += 1;
  if (v.default) s += 0.5;
  return s;
}

/**
 * Loads installed speech voices. Chrome populates the list asynchronously and
 * fires `voiceschanged`, so we listen for it (and retry briefly).
 */
export function useSpeechVoices() {
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [supported, setSupported] = useState(false);

  useEffect(() => {
    if (!isSpeechSynthesisSupported()) return;
    setSupported(true);
    const synth = window.speechSynthesis;
    const load = () => setVoices(synth.getVoices());
    load();
    synth.addEventListener("voiceschanged", load);
    const retry = window.setTimeout(load, 800);
    return () => {
      synth.removeEventListener("voiceschanged", load);
      window.clearTimeout(retry);
    };
  }, []);

  return { voices, supported };
}

/* ------------------------------------------------------------------------- */
/* Speaking                                                                  */
/* ------------------------------------------------------------------------- */

export interface SpeakOptions {
  /** Force a language; otherwise detected from the text. */
  lang?: SpeechLang;
  /** Override settings (used by the Settings "Test voice" button). */
  settings?: VoiceSettings;
  onStart?: () => void;
  onEnd?: () => void;
}

export interface SpeakResult {
  started: boolean;
  lang: SpeechLang;
  /** The chosen voice could not be found for the language. */
  missingVoice: boolean;
}

let session = 0;
let keepAlive: number | null = null;

function clearKeepAlive() {
  if (keepAlive !== null) {
    window.clearInterval(keepAlive);
    keepAlive = null;
  }
}

/** Stops any speech started by `speakText` (and anything else queued). */
export function stopSpeech() {
  if (!isSpeechSynthesisSupported()) return;
  session += 1;
  clearKeepAlive();
  window.speechSynthesis.cancel();
}

/**
 * Speaks `text` with the user's voice settings: cleans markdown/emojis,
 * detects Hindi vs English, picks a matching installed voice and reads the
 * text in short chunks so long answers are not cut off.
 */
export function speakText(text: string, options: SpeakOptions = {}): SpeakResult {
  const settings = options.settings ?? current;
  const cleaned = cleanForSpeech(text);
  const lang = options.lang ?? detectSpeechLang(cleaned);
  if (!isSpeechSynthesisSupported() || !cleaned) {
    return { started: false, lang, missingVoice: false };
  }

  const synth = window.speechSynthesis;
  stopSpeech();
  const mySession = session;

  const installed = synth.getVoices();
  const { voice, missing } = pickVoice(
    installed,
    lang,
    lang === "hi-IN" ? settings.voiceHi : settings.voiceEn,
  );
  const chunks = chunkForSpeech(cleaned);
  let index = 0;

  const finish = () => {
    if (mySession !== session) return;
    clearKeepAlive();
    options.onEnd?.();
  };

  const speakNext = () => {
    if (mySession !== session) return;
    if (index >= chunks.length) {
      finish();
      return;
    }
    const utter = new SpeechSynthesisUtterance(chunks[index]);
    index += 1;
    // Even with no matching voice we keep the BCP-47 tag: some engines
    // (Android, network voices) still pick a suitable voice from it.
    utter.lang = voice?.lang ?? lang;
    if (voice) utter.voice = voice;
    utter.rate = settings.rate;
    utter.pitch = settings.pitch;
    utter.onend = speakNext;
    utter.onerror = (event) => {
      // "interrupted"/"canceled" happen when we stop on purpose.
      if (event.error === "interrupted" || event.error === "canceled") return;
      speakNext();
    };
    synth.speak(utter);
  };

  options.onStart?.();
  speakNext();

  // Chrome desktop pauses the speech queue after ~15s of continuous output;
  // a periodic resume() keeps it going. Harmless elsewhere.
  keepAlive = window.setInterval(() => {
    if (mySession !== session) {
      clearKeepAlive();
      return;
    }
    if (synth.speaking && !synth.paused) synth.resume();
  }, 10000);

  // An empty list means voices have not loaded yet (Chrome), not "missing".
  return { started: true, lang, missingVoice: missing && installed.length > 0 };
}

/** Sample sentences used by "Test voice". */
export const VOICE_SAMPLES: Record<SpeechLang, string> = {
  "hi-IN": "नमस्ते! मैं किसान साथी हूँ। आज मौसम साफ़ है, गेहूं में हल्की सिंचाई करें।",
  "en-IN": "Hello! I am Kisan Sathi. The weather is clear today, give your wheat a light irrigation.",
};
