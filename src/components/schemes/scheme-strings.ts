import {
  BadgeIndianRupee,
  Building2,
  Droplets,
  HandCoins,
  Landmark,
  Leaf,
  ShieldCheck,
  Sprout,
  Store,
  Tractor,
  type LucideIcon,
} from "lucide-react";

import type {
  ApplicationStatus,
  EligibilityStatus,
} from "@/lib/schemes-client";
import type { Lang } from "@/lib/use-language";

/* ------------------------------------------------------------------ */
/* Translations shared by every schemes component                      */
/* ------------------------------------------------------------------ */

export const schemeStrings = {
  en: {
    title: "Government schemes",
    subtitle:
      "Find subsidies and support you may qualify for, and track your applications.",
    heroQualify: (n: number) =>
      n === 1 ? "You may qualify for 1 scheme" : `You may qualify for ${n} schemes`,
    heroNone: "Add a few details to see which schemes fit you",
    heroBasedOn: "Based on your farm profile",
    heroNoProfile:
      "Your farm profile is incomplete — results improve when you add land, crops and irrigation.",
    completeProfile: "Complete profile",
    eligible: "Eligible",
    likely: "Likely eligible",
    need_info: "Need more info",
    not_eligible: "Not eligible",
    acres: "acres",
    noCrops: "No crops added",
    noIrrigation: "Irrigation not set",
    noState: "State not set",
    detailsTitle: "A few more details",
    detailsHint:
      "Optional. These answers stay on this device and only sharpen the eligibility check.",
    age: "Your age",
    agePlaceholder: "e.g. 35",
    gender: "Gender",
    male: "Male",
    female: "Female",
    other: "Other",
    socialCategory: "Social category",
    general: "General",
    obc: "OBC",
    sc: "SC",
    st: "ST",
    ownsLand: "Is the land in your name?",
    incomeTaxpayer: "Do you pay income tax?",
    govtEmployee: "Government employee or pensioner?",
    otherPension: "Covered by NPS / EPFO / ESIC?",
    yes: "Yes",
    no: "No",
    notSure: "Not sure",
    check: "Check eligibility",
    checking: "Checking...",
    reset: "Clear",
    searchPlaceholder: "Search schemes — e.g. solar, insurance, बीमा",
    all: "All",
    sortedHint: "Best matches first",
    noResults: "No schemes match your search.",
    match: "match",
    viewDetails: "View details",
    track: "Track",
    tracking: "Tracking",
    stateRun: "State-run",
    loadError: "Could not load schemes. Please try again.",
    retry: "Try again",
    disclaimer:
      "Indicative information — always confirm on the official portal before applying.",
    // Drawer
    close: "Close",
    whyStatus: "Why this result",
    benefits: "Benefits",
    whoCanApply: "Who can apply",
    documents: "Documents checklist",
    documentsHint: "Tick what you already have. Saved on this device.",
    ready: "ready",
    howToApply: "How to apply",
    officialSite: "Open official website",
    helpline: "Helpline",
    ministry: "Ministry",
    launched: "Launched",
    loadingDetail: "Loading scheme details...",
    startTracking: "Save & track this scheme",
    alreadyTracking: "You are tracking this scheme",
    // Tracker
    myApplications: "My applications",
    myApplicationsHint: "Keep reference numbers, dates and money received in one place.",
    noApplications:
      "You are not tracking any scheme yet. Tap “Track” on a scheme to add it here.",
    totalTracked: "Tracked",
    active: "In progress",
    received: "Benefit received",
    followUps: "Follow-ups due",
    overdue: "overdue",
    status: "Status",
    appliedOn: "Applied on",
    reference: "Reference / application no.",
    referencePlaceholder: "e.g. UP123456789",
    amountReceived: "Amount received (₹)",
    nextFollowUp: "Next follow-up",
    notes: "Notes",
    notesPlaceholder: "e.g. Visited CSC, land record verification pending",
    save: "Save",
    saving: "Saving...",
    edit: "Update",
    cancel: "Cancel",
    remove: "Remove",
    removeConfirm: "Stop tracking this scheme?",
    timeline: "Status timeline",
    followUpOn: "Follow up on",
    openPortal: "Portal",
    statusLabels: {
      saved: "Saved",
      applied: "Applied",
      under_review: "Under review",
      approved: "Approved",
      rejected: "Rejected",
      received: "Benefit received",
    } as Record<ApplicationStatus, string>,
    missingLabels: {
      age: "age",
      owns_land: "land ownership",
      land_size_acres: "land size",
      irrigation_source: "irrigation source",
      crops: "crops",
      state: "state",
    } as Record<string, string>,
    needs: "Needs",
  },
  hi: {
    title: "सरकारी योजनाएं",
    subtitle:
      "जिन सब्सिडी और सहायता के आप पात्र हो सकते हैं उन्हें खोजें और अपने आवेदन ट्रैक करें।",
    heroQualify: (n: number) => `आप ${n} योजनाओं के पात्र हो सकते हैं`,
    heroNone: "कुछ जानकारी जोड़ें ताकि पता चले कौन सी योजनाएं आपके लिए हैं",
    heroBasedOn: "आपकी खेत प्रोफ़ाइल के आधार पर",
    heroNoProfile:
      "आपकी खेत प्रोफ़ाइल अधूरी है — ज़मीन, फसल और सिंचाई जोड़ने पर नतीजे बेहतर होंगे।",
    completeProfile: "प्रोफ़ाइल पूरी करें",
    eligible: "पात्र",
    likely: "संभवतः पात्र",
    need_info: "और जानकारी चाहिए",
    not_eligible: "पात्र नहीं",
    acres: "एकड़",
    noCrops: "कोई फसल नहीं जोड़ी",
    noIrrigation: "सिंचाई स्रोत नहीं जोड़ा",
    noState: "राज्य नहीं जोड़ा",
    detailsTitle: "कुछ और जानकारी",
    detailsHint:
      "वैकल्पिक। ये जवाब इसी डिवाइस पर रहते हैं और केवल पात्रता जाँच को सटीक बनाते हैं।",
    age: "आपकी उम्र",
    agePlaceholder: "जैसे 35",
    gender: "लिंग",
    male: "पुरुष",
    female: "महिला",
    other: "अन्य",
    socialCategory: "सामाजिक वर्ग",
    general: "सामान्य",
    obc: "ओबीसी",
    sc: "अनुसूचित जाति",
    st: "अनुसूचित जनजाति",
    ownsLand: "क्या ज़मीन आपके नाम पर है?",
    incomeTaxpayer: "क्या आप आयकर भरते हैं?",
    govtEmployee: "सरकारी कर्मचारी या पेंशनभोगी?",
    otherPension: "NPS / EPFO / ESIC में शामिल?",
    yes: "हाँ",
    no: "नहीं",
    notSure: "पता नहीं",
    check: "पात्रता जाँचें",
    checking: "जाँच हो रही है...",
    reset: "साफ़ करें",
    searchPlaceholder: "योजना खोजें — जैसे सोलर, बीमा, insurance",
    all: "सभी",
    sortedHint: "सबसे उपयुक्त पहले",
    noResults: "आपकी खोज से कोई योजना नहीं मिली।",
    match: "मेल",
    viewDetails: "विवरण देखें",
    track: "ट्रैक करें",
    tracking: "ट्रैक हो रही",
    stateRun: "राज्य द्वारा",
    loadError: "योजनाएं लोड नहीं हो सकीं। कृपया फिर से कोशिश करें।",
    retry: "फिर कोशिश करें",
    disclaimer:
      "सांकेतिक जानकारी — आवेदन से पहले आधिकारिक पोर्टल पर ज़रूर पुष्टि करें।",
    close: "बंद करें",
    whyStatus: "यह नतीजा क्यों",
    benefits: "लाभ",
    whoCanApply: "कौन आवेदन कर सकता है",
    documents: "दस्तावेज़ सूची",
    documentsHint: "जो आपके पास हैं उन पर निशान लगाएं। इसी डिवाइस पर सहेजा जाता है।",
    ready: "तैयार",
    howToApply: "आवेदन कैसे करें",
    officialSite: "आधिकारिक वेबसाइट खोलें",
    helpline: "हेल्पलाइन",
    ministry: "मंत्रालय",
    launched: "शुरुआत",
    loadingDetail: "योजना का विवरण लोड हो रहा है...",
    startTracking: "सहेजें और ट्रैक करें",
    alreadyTracking: "आप यह योजना ट्रैक कर रहे हैं",
    myApplications: "मेरे आवेदन",
    myApplicationsHint: "संदर्भ संख्या, तारीखें और मिली राशि एक जगह रखें।",
    noApplications:
      "आप अभी कोई योजना ट्रैक नहीं कर रहे। किसी योजना पर “ट्रैक करें” दबाकर यहाँ जोड़ें।",
    totalTracked: "ट्रैक",
    active: "प्रक्रिया में",
    received: "मिला लाभ",
    followUps: "फॉलो-अप बाकी",
    overdue: "समय निकला",
    status: "स्थिति",
    appliedOn: "आवेदन तिथि",
    reference: "संदर्भ / आवेदन संख्या",
    referencePlaceholder: "जैसे UP123456789",
    amountReceived: "मिली राशि (₹)",
    nextFollowUp: "अगला फॉलो-अप",
    notes: "टिप्पणी",
    notesPlaceholder: "जैसे CSC गए, भूमि रिकॉर्ड सत्यापन बाकी",
    save: "सहेजें",
    saving: "सहेजा जा रहा है...",
    edit: "अपडेट करें",
    cancel: "रद्द करें",
    remove: "हटाएं",
    removeConfirm: "इस योजना की ट्रैकिंग बंद करें?",
    timeline: "स्थिति समयरेखा",
    followUpOn: "फॉलो-अप",
    openPortal: "पोर्टल",
    statusLabels: {
      saved: "सहेजी गई",
      applied: "आवेदन किया",
      under_review: "जाँच में",
      approved: "मंज़ूर",
      rejected: "अस्वीकृत",
      received: "लाभ मिला",
    } as Record<ApplicationStatus, string>,
    missingLabels: {
      age: "उम्र",
      owns_land: "ज़मीन का मालिकाना",
      land_size_acres: "रकबा",
      irrigation_source: "सिंचाई स्रोत",
      crops: "फसलें",
      state: "राज्य",
    } as Record<string, string>,
    needs: "चाहिए",
  },
};

export type SchemeStrings = (typeof schemeStrings)["en"];

/* ------------------------------------------------------------------ */
/* Category / status metadata                                          */
/* ------------------------------------------------------------------ */

export const CATEGORY_ICONS: Record<string, LucideIcon> = {
  income_support: BadgeIndianRupee,
  insurance: ShieldCheck,
  credit: HandCoins,
  irrigation: Droplets,
  mechanisation: Tractor,
  organic: Leaf,
  crop_development: Sprout,
  market: Store,
  infrastructure: Building2,
  pension: Landmark,
};

export const CATEGORY_LABELS: Record<string, { en: string; hi: string }> = {
  income_support: { en: "Income support", hi: "आय सहायता" },
  insurance: { en: "Crop insurance", hi: "फसल बीमा" },
  credit: { en: "Credit & loans", hi: "ऋण व कर्ज़" },
  irrigation: { en: "Irrigation & solar", hi: "सिंचाई व सौर" },
  mechanisation: { en: "Farm machinery", hi: "कृषि यंत्र" },
  organic: { en: "Organic & soil", hi: "जैविक व मिट्टी" },
  crop_development: { en: "Crop development", hi: "फसल विकास" },
  market: { en: "Market & prices", hi: "बाज़ार व दाम" },
  infrastructure: { en: "Infrastructure", hi: "बुनियादी ढांचा" },
  pension: { en: "Pension", hi: "पेंशन" },
};

export function categoryLabel(key: string, lang: Lang): string {
  return CATEGORY_LABELS[key]?.[lang] ?? key;
}

export const ELIGIBILITY_STYLES: Record<
  EligibilityStatus,
  { badge: string; dot: string; bar: string }
> = {
  eligible: {
    badge: "border-emerald-200 bg-emerald-50 text-emerald-800",
    dot: "bg-emerald-500",
    bar: "bg-emerald-500",
  },
  likely: {
    badge: "border-sky-200 bg-sky-50 text-sky-800",
    dot: "bg-sky-500",
    bar: "bg-sky-500",
  },
  need_info: {
    badge: "border-amber-200 bg-amber-50 text-amber-800",
    dot: "bg-amber-500",
    bar: "bg-amber-400",
  },
  not_eligible: {
    badge: "border-slate-200 bg-slate-100 text-slate-600",
    dot: "bg-slate-400",
    bar: "bg-slate-300",
  },
};

export const APPLICATION_STYLES: Record<ApplicationStatus, string> = {
  saved: "border-slate-200 bg-slate-50 text-slate-700",
  applied: "border-sky-200 bg-sky-50 text-sky-800",
  under_review: "border-amber-200 bg-amber-50 text-amber-800",
  approved: "border-emerald-200 bg-emerald-50 text-emerald-800",
  rejected: "border-rose-200 bg-rose-50 text-rose-700",
  received: "border-emerald-300 bg-emerald-100 text-emerald-900",
};

export function rupees(n: number): string {
  return `₹${Math.round(n).toLocaleString("en-IN")}`;
}

export function formatDate(iso: string | null, lang: Lang): string {
  if (!iso) return "—";
  const d = new Date(iso.length === 10 ? `${iso}T00:00:00` : iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString(lang === "hi" ? "hi-IN" : "en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}
