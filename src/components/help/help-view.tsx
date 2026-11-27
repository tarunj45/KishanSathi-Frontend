"use client";

import Link from "next/link";
import { useEffect, useId, useMemo, useState } from "react";
import {
  ArrowRight,
  BookOpen,
  BrainCircuit,
  Check,
  ChevronDown,
  Copy,
  HelpCircle,
  Info,
  MessageSquareHeart,
  Mic,
  Phone,
  Rocket,
  Search,
  Settings,
  Share2,
  X,
} from "lucide-react";

import { APP_VERSION } from "@/components/settings/app-info";
import { Button, buttonStyles } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useLanguage, type Lang } from "@/lib/use-language";
import { cn } from "@/lib/utils";

import {
  FAQ_GROUPS,
  GETTING_STARTED,
  HELPLINES,
  HOW_AI_WORKS,
  type FaqGroup,
  type FaqItem,
} from "./help-content";

const strings = {
  en: {
    eyebrow: "Help & About",
    title: "How can we help?",
    subtitle: "Guides, answers and helplines for every Kisan Sathi feature — in Hindi and English.",
    searchLabel: "Search help",
    searchPlaceholder: "Search e.g. “bigha”, “mandi price”, “photo”…",
    clear: "Clear search",
    results: (n: number) => `${n} answer${n === 1 ? "" : "s"} found`,
    noResults: "No answers match your search. Try another word, ask the voice assistant, or call the Kisan Call Centre.",
    jump: "On this page",
    nav: {
      start: "Getting started",
      faq: "FAQ",
      ai: "How the AI works",
      helplines: "Helplines",
      links: "All features",
      contact: "Feedback",
    },
    startTitle: "Getting started",
    startDesc: "Six steps to get the most out of Kisan Sathi.",
    faqTitle: "Frequently asked questions",
    faqDesc: "Grouped by feature. Tap a question to see the answer.",
    newBadge: "New",
    open: "Open",
    expandAll: "Expand all",
    collapseAll: "Collapse all",
    aiTitle: "How the AI works",
    aiDesc: "In plain words: what happens behind each smart feature, and its limits.",
    aiDisclaimer:
      "AI can make mistakes. For pesticides, loans or anything costly, double-check with your KVK, agriculture officer or bank.",
    helpTitle: "Important helplines",
    helpDesc: "Tap a number to call. These are official government helplines.",
    call: "Call",
    linksTitle: "All features",
    linksDesc: "Jump straight to any part of the app.",
    contactTitle: "Questions or feedback",
    contactDesc: "Stuck on something, found a problem or have an idea? We'd love to hear it.",
    askVoice: "Ask the voice assistant",
    askCommunity: "Ask the community",
    feedbackLabel: "Your feedback",
    feedbackPlaceholder: "What worked, what didn't, what should we add?",
    share: "Share feedback",
    copy: "Copy feedback",
    copied: "Copied — paste it in WhatsApp, SMS or email.",
    shared: "Thanks for sharing!",
    feedbackHint: "Your app version and device type are added automatically so we can fix problems faster.",
    feedbackTitle: "Kisan Sathi feedback",
    version: "Version",
    device: "Device",
    settings: "Settings",
    aboutLine: (v: string) => `Kisan Sathi v${v} · free for farmers · works in Hindi and English`,
  },
  hi: {
    eyebrow: "मदद और जानकारी",
    title: "हम आपकी क्या मदद करें?",
    subtitle: "किसान साथी की हर सुविधा के लिए गाइड, जवाब और हेल्पलाइन — हिंदी और अंग्रेज़ी में।",
    searchLabel: "मदद खोजें",
    searchPlaceholder: "खोजें, जैसे “बीघा”, “मंडी भाव”, “फ़ोटो”…",
    clear: "खोज साफ़ करें",
    results: (n: number) => `${n} जवाब मिले`,
    noResults: "आपकी खोज से कोई जवाब नहीं मिला। कोई दूसरा शब्द आज़माएँ, वॉइस असिस्टेंट से पूछें, या किसान कॉल सेंटर पर फ़ोन करें।",
    jump: "इस पेज पर",
    nav: {
      start: "शुरुआत",
      faq: "सवाल-जवाब",
      ai: "AI कैसे काम करता है",
      helplines: "हेल्पलाइन",
      links: "सभी सुविधाएँ",
      contact: "सुझाव",
    },
    startTitle: "शुरुआत कैसे करें",
    startDesc: "किसान साथी का पूरा फ़ायदा उठाने के छह कदम।",
    faqTitle: "अक्सर पूछे जाने वाले सवाल",
    faqDesc: "सुविधा के अनुसार बँटे हुए। जवाब देखने के लिए सवाल पर दबाएँ।",
    newBadge: "नया",
    open: "खोलें",
    expandAll: "सब खोलें",
    collapseAll: "सब बंद करें",
    aiTitle: "AI कैसे काम करता है",
    aiDesc: "आसान शब्दों में: हर स्मार्ट सुविधा के पीछे क्या होता है, और उसकी सीमाएँ।",
    aiDisclaimer:
      "AI से गलती हो सकती है। दवाइयों, लोन या किसी भी महँगे फ़ैसले से पहले अपने KVK, कृषि अधिकारी या बैंक से पक्का कर लें।",
    helpTitle: "ज़रूरी हेल्पलाइन",
    helpDesc: "फ़ोन करने के लिए नंबर पर दबाएँ। ये सरकारी हेल्पलाइन हैं।",
    call: "कॉल करें",
    linksTitle: "सभी सुविधाएँ",
    linksDesc: "ऐप के किसी भी हिस्से पर सीधे जाएँ।",
    contactTitle: "सवाल या सुझाव",
    contactDesc: "कहीं अटके, कोई दिक्कत मिली या कोई नया विचार है? हमें ज़रूर बताएँ।",
    askVoice: "वॉइस असिस्टेंट से पूछें",
    askCommunity: "समुदाय से पूछें",
    feedbackLabel: "आपका सुझाव",
    feedbackPlaceholder: "क्या अच्छा लगा, क्या नहीं, और क्या जोड़ना चाहिए?",
    share: "सुझाव भेजें",
    copy: "सुझाव कॉपी करें",
    copied: "कॉपी हो गया — इसे WhatsApp, SMS या ईमेल में पेस्ट करें।",
    shared: "सुझाव भेजने के लिए धन्यवाद!",
    feedbackHint: "ऐप का संस्करण और डिवाइस का प्रकार अपने-आप जुड़ जाता है ताकि हम दिक्कतें जल्दी ठीक कर सकें।",
    feedbackTitle: "किसान साथी सुझाव",
    version: "संस्करण",
    device: "डिवाइस",
    settings: "सेटिंग्स",
    aboutLine: (v: string) => `किसान साथी v${v} · किसानों के लिए मुफ़्त · हिंदी और अंग्रेज़ी में`,
  },
};

type Strings = (typeof strings)["en"];

function normalize(s: string) {
  return s.toLowerCase().normalize("NFC");
}

function matches(item: FaqItem, group: FaqGroup, terms: string[]) {
  const hay = normalize(
    [item.q.en, item.q.hi, item.a.en, item.a.hi, group.title.en, group.title.hi].join(" "),
  );
  return terms.every((term) => hay.includes(term));
}

export function HelpView() {
  const { lang } = useLanguage();
  const t = strings[lang];
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState<Set<string>>(() => new Set());

  const terms = useMemo(
    () => normalize(query).split(/\s+/).filter(Boolean),
    [query],
  );
  const searching = terms.length > 0;

  const filtered = useMemo(() => {
    if (!searching) return FAQ_GROUPS.map((g) => ({ group: g, items: g.items }));
    return FAQ_GROUPS.map((g) => ({
      group: g,
      items: g.items.filter((item) => matches(item, g, terms)),
    })).filter((x) => x.items.length > 0);
  }, [searching, terms]);

  const resultCount = filtered.reduce((n, x) => n + x.items.length, 0);
  const allKeys = useMemo(
    () => FAQ_GROUPS.flatMap((g) => g.items.map((_, i) => `${g.id}-${i}`)),
    [],
  );
  const allOpen = open.size >= allKeys.length;

  const toggle = (key: string) =>
    setOpen((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });

  // Support /help#faq-soil style deep links.
  useEffect(() => {
    const hash = window.location.hash.slice(1);
    if (!hash) return;
    const el = document.getElementById(hash);
    if (el) el.scrollIntoView({ block: "start" });
  }, []);

  const navItems: { id: string; label: string }[] = [
    { id: "start", label: t.nav.start },
    { id: "faq", label: t.nav.faq },
    { id: "ai", label: t.nav.ai },
    { id: "helplines", label: t.nav.helplines },
    { id: "links", label: t.nav.links },
    { id: "contact", label: t.nav.contact },
  ];

  return (
    <div className="mx-auto max-w-5xl space-y-5">
      {/* Hero + search */}
      <Card className="overflow-hidden p-0">
        <div className="bg-gradient-to-br from-emerald-600 to-emerald-800 p-5 text-white sm:p-8">
          <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-emerald-100">
            <BookOpen className="h-4 w-4" aria-hidden />
            {t.eyebrow}
          </p>
          <h1 className="mt-2 text-2xl font-semibold sm:text-3xl">{t.title}</h1>
          <p className="mt-1 max-w-2xl text-sm leading-6 text-emerald-50/90">{t.subtitle}</p>

          <form role="search" className="relative mt-5 max-w-2xl" onSubmit={(e) => e.preventDefault()}>
            <label htmlFor="help-search" className="sr-only">
              {t.searchLabel}
            </label>
            <Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" aria-hidden />
            <input
              id="help-search"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t.searchPlaceholder}
              autoComplete="off"
              className="w-full rounded-2xl border-0 bg-white py-3.5 pl-12 pr-12 text-sm text-slate-800 shadow-lg outline-none placeholder:text-slate-400 focus:ring-4 focus:ring-emerald-300/60"
            />
            {query ? (
              <button
                type="button"
                onClick={() => setQuery("")}
                aria-label={t.clear}
                className="absolute right-3 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full text-slate-500 hover:bg-slate-100"
              >
                <X className="h-4 w-4" aria-hidden />
              </button>
            ) : null}
          </form>
          <p className="mt-2 min-h-[1.25rem] text-xs text-emerald-50" aria-live="polite">
            {searching ? t.results(resultCount) : ""}
          </p>
        </div>
        {!searching ? (
          <nav aria-label={t.jump} className="scroll-slim flex gap-2 overflow-x-auto px-4 py-3 sm:px-6">
            {navItems.map((n) => (
              <a
                key={n.id}
                href={`#${n.id}`}
                className="shrink-0 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:border-emerald-300 hover:bg-emerald-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
              >
                {n.label}
              </a>
            ))}
          </nav>
        ) : null}
      </Card>

      {searching ? (
        <SearchResults t={t} lang={lang} filtered={filtered} />
      ) : (
        <>
          <GettingStarted t={t} lang={lang} />

          {/* FAQ */}
          <section id="faq" aria-labelledby="faq-heading" className="scroll-mt-24">
            <Card className="p-5 sm:p-6">
              <SectionHeader
                icon={HelpCircle}
                id="faq-heading"
                title={t.faqTitle}
                desc={t.faqDesc}
                action={
                  <button
                    type="button"
                    onClick={() => setOpen(allOpen ? new Set() : new Set(allKeys))}
                    className="shrink-0 rounded-full border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
                  >
                    {allOpen ? t.collapseAll : t.expandAll}
                  </button>
                }
              />
              <div className="mt-5 space-y-6">
                {FAQ_GROUPS.map((g) => (
                  <FaqGroupBlock
                    key={g.id}
                    t={t}
                    lang={lang}
                    group={g}
                    items={g.items}
                    isOpen={(i) => open.has(`${g.id}-${i}`)}
                    onToggle={(i) => toggle(`${g.id}-${i}`)}
                  />
                ))}
              </div>
            </Card>
          </section>

          <HowAiWorks t={t} lang={lang} />
          <Helplines t={t} lang={lang} />
          <QuickLinks t={t} lang={lang} />
          <Feedback t={t} lang={lang} />
        </>
      )}

      {searching ? <Helplines t={t} lang={lang} /> : null}

      <p className="flex items-center justify-center gap-2 pb-2 text-center text-xs text-slate-500">
        <Info className="h-3.5 w-3.5" aria-hidden />
        {t.aboutLine(APP_VERSION)}
        <Link href="/settings#about" className="font-semibold text-emerald-700 hover:underline">
          {t.settings}
        </Link>
      </p>
    </div>
  );
}

function SectionHeader({
  icon: Icon,
  id,
  title,
  desc,
  action,
}: {
  icon: typeof HelpCircle;
  id: string;
  title: string;
  desc: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex items-start justify-between gap-3">
      <div className="flex items-start gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-700">
          <Icon className="h-5 w-5" aria-hidden />
        </span>
        <div>
          <h2 id={id} className="text-lg font-semibold text-slate-900">
            {title}
          </h2>
          <p className="mt-0.5 text-sm leading-6 text-slate-500">{desc}</p>
        </div>
      </div>
      {action}
    </div>
  );
}

function GettingStarted({ t, lang }: { t: Strings; lang: Lang }) {
  return (
    <section id="start" aria-labelledby="start-heading" className="scroll-mt-24">
      <Card className="p-5 sm:p-6">
        <SectionHeader icon={Rocket} id="start-heading" title={t.startTitle} desc={t.startDesc} />
        <ol className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {GETTING_STARTED.map((step, i) => (
            <li key={step.title.en} className="flex gap-3 rounded-2xl border border-slate-200 bg-slate-50/60 p-4">
              <span
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-sm font-bold text-white"
                aria-hidden
              >
                {i + 1}
              </span>
              <div>
                <p className="text-sm font-semibold text-slate-900">{step.title[lang]}</p>
                <p className="mt-1 text-xs leading-5 text-slate-600">{step.body[lang]}</p>
              </div>
            </li>
          ))}
        </ol>
      </Card>
    </section>
  );
}

function FaqGroupBlock({
  t,
  lang,
  group,
  items,
  isOpen,
  onToggle,
}: {
  t: Strings;
  lang: Lang;
  group: FaqGroup;
  items: FaqItem[];
  isOpen: (i: number) => boolean;
  onToggle: (i: number) => void;
}) {
  const Icon = group.icon;
  return (
    <div id={`faq-${group.id}`} className="scroll-mt-24">
      <div className="flex items-center justify-between gap-2">
        <h3 className="flex items-center gap-2 text-sm font-semibold text-slate-900">
          <Icon className="h-4 w-4 text-emerald-600" aria-hidden />
          {group.title[lang]}
          {group.isNew ? (
            <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold uppercase text-amber-800">
              {t.newBadge}
            </span>
          ) : null}
        </h3>
        <Link
          href={group.href}
          className="flex shrink-0 items-center gap-1 rounded-full px-2 py-1 text-xs font-semibold text-emerald-700 hover:bg-emerald-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
        >
          {t.open}
          <span className="sr-only">{group.title[lang]}</span>
          <ArrowRight className="h-3.5 w-3.5" aria-hidden />
        </Link>
      </div>
      <div className="mt-2 divide-y divide-slate-100 overflow-hidden rounded-2xl border border-slate-200">
        {items.map((item, i) => (
          <Accordion key={item.q.en} item={item} lang={lang} open={isOpen(i)} onToggle={() => onToggle(i)} />
        ))}
      </div>
    </div>
  );
}

function Accordion({
  item,
  lang,
  open,
  onToggle,
}: {
  item: FaqItem;
  lang: Lang;
  open: boolean;
  onToggle: () => void;
}) {
  const id = useId();
  return (
    <div className="bg-white">
      <h4>
        <button
          type="button"
          id={`${id}-btn`}
          aria-expanded={open}
          aria-controls={`${id}-panel`}
          onClick={onToggle}
          className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left text-sm font-medium text-slate-800 transition hover:bg-slate-50 focus-visible:bg-emerald-50 focus-visible:outline-none"
        >
          <span>{item.q[lang]}</span>
          <ChevronDown
            className={cn("h-4 w-4 shrink-0 text-slate-400 transition", open && "rotate-180")}
            aria-hidden
          />
        </button>
      </h4>
      <div
        id={`${id}-panel`}
        role="region"
        aria-labelledby={`${id}-btn`}
        hidden={!open}
        className="px-4 pb-4 text-sm leading-6 text-slate-600"
      >
        {item.a[lang]}
      </div>
    </div>
  );
}

function SearchResults({
  t,
  lang,
  filtered,
}: {
  t: Strings;
  lang: Lang;
  filtered: { group: FaqGroup; items: FaqItem[] }[];
}) {
  if (filtered.length === 0) {
    return (
      <Card className="p-6 text-center">
        <HelpCircle className="mx-auto h-8 w-8 text-slate-300" aria-hidden />
        <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-600">{t.noResults}</p>
        <Link href="/voice-assistant" className={buttonStyles("secondary", "mt-4 px-4 py-2.5")}>
          <Mic className="h-4 w-4" aria-hidden />
          {t.askVoice}
        </Link>
      </Card>
    );
  }
  return (
    <Card className="space-y-6 p-5 sm:p-6">
      {filtered.map(({ group, items }) => (
        <FaqGroupBlock
          key={group.id}
          t={t}
          lang={lang}
          group={group}
          items={items}
          isOpen={() => true}
          onToggle={() => undefined}
        />
      ))}
    </Card>
  );
}

function HowAiWorks({ t, lang }: { t: Strings; lang: Lang }) {
  return (
    <section id="ai" aria-labelledby="ai-heading" className="scroll-mt-24">
      <Card className="p-5 sm:p-6">
        <SectionHeader icon={BrainCircuit} id="ai-heading" title={t.aiTitle} desc={t.aiDesc} />
        <div className="mt-5 grid gap-3 md:grid-cols-2">
          {HOW_AI_WORKS.map((topic) => (
            <article key={topic.title.en} className="rounded-2xl border border-slate-200 p-4">
              <h3 className="text-sm font-semibold text-slate-900">{topic.title[lang]}</h3>
              <p className="mt-1.5 text-sm leading-6 text-slate-600">{topic.body[lang]}</p>
              <ul className="mt-2 space-y-1">
                {topic.points.map((p) => (
                  <li key={p.en} className="flex gap-2 text-xs leading-5 text-slate-600">
                    <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" aria-hidden />
                    {p[lang]}
                  </li>
                ))}
              </ul>
            </article>
          ))}
        </div>
        <p className="mt-4 rounded-2xl bg-amber-50 px-4 py-3 text-xs leading-5 text-amber-900">
          {t.aiDisclaimer}
        </p>
      </Card>
    </section>
  );
}

function Helplines({ t, lang }: { t: Strings; lang: Lang }) {
  return (
    <section id="helplines" aria-labelledby="helplines-heading" className="scroll-mt-24">
      <Card className="p-5 sm:p-6">
        <SectionHeader icon={Phone} id="helplines-heading" title={t.helpTitle} desc={t.helpDesc} />
        <ul className="mt-5 grid gap-3 sm:grid-cols-3">
          {HELPLINES.map((h) => (
            <li key={h.tel} className="flex flex-col rounded-2xl border border-emerald-200 bg-emerald-50/50 p-4">
              <p className="text-sm font-semibold text-slate-900">{h.name[lang]}</p>
              <p className="mt-1 flex-1 text-xs leading-5 text-slate-600">{h.note[lang]}</p>
              <a
                href={`tel:${h.tel}`}
                aria-label={`${t.call} ${h.name[lang]} ${h.number}`}
                className={buttonStyles("primary", "mt-3 px-4 py-2.5 text-base tracking-wide")}
              >
                <Phone className="h-4 w-4" aria-hidden />
                {h.number}
              </a>
            </li>
          ))}
        </ul>
      </Card>
    </section>
  );
}

function QuickLinks({ t, lang }: { t: Strings; lang: Lang }) {
  return (
    <section id="links" aria-labelledby="links-heading" className="scroll-mt-24">
      <Card className="p-5 sm:p-6">
        <SectionHeader icon={Settings} id="links-heading" title={t.linksTitle} desc={t.linksDesc} />
        <ul className="mt-5 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {FAQ_GROUPS.map((g) => {
            const Icon = g.icon;
            return (
              <li key={g.id}>
                <Link
                  href={g.href}
                  className="group flex h-full items-start gap-3 rounded-2xl border border-slate-200 bg-white p-3 transition hover:border-emerald-300 hover:bg-emerald-50/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
                >
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 group-hover:bg-white">
                    <Icon className="h-4 w-4" aria-hidden />
                  </span>
                  <span className="min-w-0">
                    <span className="flex items-center gap-1.5 text-sm font-semibold text-slate-900">
                      {g.title[lang]}
                      {g.isNew ? (
                        <span className="rounded-full bg-amber-100 px-1.5 py-0.5 text-[9px] font-bold uppercase text-amber-800">
                          {t.newBadge}
                        </span>
                      ) : null}
                    </span>
                    <span className="mt-0.5 block text-xs leading-5 text-slate-500">{g.blurb[lang]}</span>
                  </span>
                </Link>
              </li>
            );
          })}
          <li>
            <Link
              href="/settings"
              className="group flex h-full items-start gap-3 rounded-2xl border border-slate-200 bg-white p-3 transition hover:border-emerald-300 hover:bg-emerald-50/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
            >
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 group-hover:bg-white">
                <Settings className="h-4 w-4" aria-hidden />
              </span>
              <span className="min-w-0">
                <span className="block text-sm font-semibold text-slate-900">{t.settings}</span>
                <span className="mt-0.5 block text-xs leading-5 text-slate-500">
                  {lang === "hi" ? "भाषा, आवाज़, अक्षर, इकाइयाँ" : "Language, voice, text size, units"}
                </span>
              </span>
            </Link>
          </li>
        </ul>
      </Card>
    </section>
  );
}

function Feedback({ t, lang }: { t: Strings; lang: Lang }) {
  const [message, setMessage] = useState("");
  const [status, setStatus] = useState<"idle" | "copied" | "shared">("idle");
  const [canShare, setCanShare] = useState(false);

  useEffect(() => {
    setCanShare(typeof navigator !== "undefined" && typeof navigator.share === "function");
  }, []);

  const compose = () => {
    const device = typeof navigator !== "undefined" ? navigator.userAgent : "";
    return [
      t.feedbackTitle,
      "",
      message.trim(),
      "",
      `${t.version}: ${APP_VERSION}`,
      `${t.device}: ${device}`,
      `Lang: ${lang}`,
    ].join("\n");
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(compose());
      setStatus("copied");
    } catch {
      setStatus("idle");
    }
  };

  const share = async () => {
    try {
      await navigator.share({ title: t.feedbackTitle, text: compose() });
      setStatus("shared");
    } catch {
      /* user cancelled the share sheet */
    }
  };

  return (
    <section id="contact" aria-labelledby="contact-heading" className="scroll-mt-24">
      <Card className="p-5 sm:p-6">
        <SectionHeader
          icon={MessageSquareHeart}
          id="contact-heading"
          title={t.contactTitle}
          desc={t.contactDesc}
        />
        <div className="mt-5 grid gap-5 md:grid-cols-[1fr_1.4fr]">
          <div className="flex flex-col gap-2">
            <Link href="/voice-assistant" className={buttonStyles("secondary", "justify-start px-4 py-3")}>
              <Mic className="h-4 w-4" aria-hidden />
              {t.askVoice}
            </Link>
            <Link href="/community" className={buttonStyles("secondary", "justify-start px-4 py-3")}>
              <HelpCircle className="h-4 w-4" aria-hidden />
              {t.askCommunity}
            </Link>
            <a href="tel:18001801551" className={buttonStyles("secondary", "justify-start px-4 py-3")}>
              <Phone className="h-4 w-4" aria-hidden />
              {lang === "hi" ? "किसान कॉल सेंटर" : "Kisan Call Centre"} · 1800-180-1551
            </a>
          </div>
          <div>
            <label htmlFor="help-feedback" className="text-sm font-medium text-slate-800">
              {t.feedbackLabel}
            </label>
            <textarea
              id="help-feedback"
              rows={4}
              value={message}
              onChange={(e) => {
                setMessage(e.target.value);
                setStatus("idle");
              }}
              placeholder={t.feedbackPlaceholder}
              aria-describedby="help-feedback-hint"
              className="mt-2 w-full resize-y rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-emerald-400 focus:ring-2 focus:ring-emerald-100"
            />
            <p id="help-feedback-hint" className="mt-1 text-xs text-slate-500">
              {t.feedbackHint}
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              {canShare ? (
                <Button type="button" onClick={share} disabled={!message.trim()} className="px-4 py-2.5">
                  <Share2 className="h-4 w-4" aria-hidden />
                  {t.share}
                </Button>
              ) : null}
              <Button
                type="button"
                variant={canShare ? "secondary" : "primary"}
                onClick={copy}
                disabled={!message.trim()}
                className="px-4 py-2.5"
              >
                <Copy className="h-4 w-4" aria-hidden />
                {t.copy}
              </Button>
            </div>
            {status !== "idle" ? (
              <p role="status" className="mt-2 flex items-center gap-1.5 text-sm text-emerald-700">
                <Check className="h-4 w-4" aria-hidden />
                {status === "copied" ? t.copied : t.shared}
              </p>
            ) : null}
          </div>
        </div>
      </Card>
    </section>
  );
}
