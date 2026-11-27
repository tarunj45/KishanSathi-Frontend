import {
  Bean,
  Carrot,
  Cherry,
  Droplet,
  Flame,
  Hammer,
  Milk,
  Package,
  Sprout,
  SprayCan,
  Tractor,
  Wheat,
  Combine,
  Nut,
  type LucideIcon,
} from "lucide-react";

import type { Lang } from "@/lib/use-language";

/** Every user-facing string on the marketplace, in English and Hindi. */
export const marketStrings = {
  en: {
    title: "Kisan Marketplace",
    subtitle: "Sell your produce, rent out equipment and post what you need to buy.",
    tabSell: "Buy produce",
    tabRent: "Rent equipment",
    tabBuy: "Buy requests",
    tabMine: "My listings",
    newListing: "Post listing",
    searchPlaceholder: "Search wheat, tractor, village...",
    allCategories: "All categories",
    state: "State",
    district: "District",
    minPrice: "Min ₹",
    maxPrice: "Max ₹",
    nearMe: "Near me",
    anyDistance: "Any distance",
    within: "Within {n} km",
    sort: "Sort",
    sortNewest: "Newest first",
    sortPriceAsc: "Price: low to high",
    sortPriceDesc: "Price: high to low",
    sortNearest: "Nearest first",
    clearFilters: "Clear filters",
    filters: "Filters",
    noLocation: "Add your farm location in your profile to see distance and nearby listings.",
    activeListings: "Active listings",
    nearbyListings: "Near you (50 km)",
    myActive: "My active listings",
    myViews: "Views on my listings",
    postsLeft: "{n} of {m} posts left today",
    loadMore: "Load more",
    showing: "Showing {n} of {m}",
    emptyBrowse: "No listings match. Try clearing filters, or be the first to post one.",
    emptyMine: "You have not posted anything yet. Tap “Post listing” to sell produce or rent out equipment.",
    loadError: "Could not load the marketplace. Please try again.",
    retry: "Try again",
    negotiable: "Negotiable",
    fixedPrice: "Fixed price",
    views: "views",
    kmAway: "km away",
    posted: "Posted",
    expires: "Expires",
    expired: "Expired",
    sold: "Sold",
    closed: "Closed",
    active: "Active",
    yours: "Your listing",
    seller: "Posted by",
    buyer: "Wanted by",
    quantity: "Quantity",
    description: "Details",
    call: "Call",
    whatsapp: "WhatsApp",
    whatsappText: "Namaste, I saw your listing “{t}” on Kisan Sathi. Is it still available?",
    edit: "Edit",
    markSold: "Mark sold",
    close: "Close listing",
    reopen: "Re-open",
    delete: "Delete",
    deleteConfirm: "Delete this listing permanently?",
    closeModal: "Close",
    fairLow: "Below mandi rate",
    fairFair: "Fair price",
    fairHigh: "Above mandi rate",
    fairDetail: "Mandi modal price for {c}: ₹{r}/qtl. This ask: ₹{a}/qtl ({d}%).",
    fairSourceRef: "Reference price",
    fairSourceLive: "Recent mandi data",
    // form
    formNew: "Post a new listing",
    formEdit: "Edit listing",
    type: "What do you want to do?",
    typeSell: "Sell produce",
    typeRent: "Rent out equipment",
    typeBuy: "Buy something",
    listingTitle: "Title",
    titlePlaceholderSell: "e.g. Sharbati wheat, clean and dry",
    titlePlaceholderRent: "e.g. Tractor with rotavator on rent",
    titlePlaceholderBuy: "e.g. Need certified gram seed",
    category: "Category",
    itemName: "Crop / equipment name",
    itemPlaceholder: "e.g. Wheat (Sharbati) / Mahindra 575 DI",
    qty: "Quantity (optional)",
    unit: "Unit",
    price: "Price (₹)",
    priceUnit: "Price per",
    budget: "Budget (₹)",
    isNegotiable: "Price is negotiable",
    phone: "Contact phone",
    phoneHint: "Leave blank to use your registered mobile.",
    details: "Details (optional)",
    detailsPlaceholder: "Variety, quality, moisture, pickup point, availability...",
    photo: "Photo (optional)",
    addPhoto: "Add photo",
    changePhoto: "Change photo",
    removePhoto: "Remove photo",
    compressing: "Compressing photo...",
    photoError: "Could not read this photo. Try another image.",
    duration: "Keep listing open for",
    days: "days",
    submitNew: "Post listing",
    submitEdit: "Save changes",
    saving: "Saving...",
    cancel: "Cancel",
    titleRequired: "Please enter a title (at least 3 letters).",
    itemRequired: "Please enter the crop or equipment name.",
    priceRequired: "Enter a price greater than 0.",
    phoneInvalid: "Enter a valid 10-digit mobile number.",
    qtyUnitBoth: "Choose a unit for the quantity.",
    location: "Location",
    locationHint: "Your village and district from your profile are shown. Exact location is never shared.",
  },
  hi: {
    title: "किसान बाज़ार",
    subtitle: "अपनी उपज बेचें, औज़ार किराये पर दें और जो खरीदना है उसकी मांग डालें।",
    tabSell: "उपज खरीदें",
    tabRent: "किराये पर औज़ार",
    tabBuy: "खरीद की मांग",
    tabMine: "मेरी लिस्टिंग",
    newListing: "लिस्टिंग डालें",
    searchPlaceholder: "गेहूं, ट्रैक्टर, गांव खोजें...",
    allCategories: "सभी श्रेणियां",
    state: "राज्य",
    district: "ज़िला",
    minPrice: "न्यूनतम ₹",
    maxPrice: "अधिकतम ₹",
    nearMe: "मेरे पास",
    anyDistance: "कोई भी दूरी",
    within: "{n} कि.मी. के अंदर",
    sort: "क्रम",
    sortNewest: "नए पहले",
    sortPriceAsc: "कीमत: कम से ज़्यादा",
    sortPriceDesc: "कीमत: ज़्यादा से कम",
    sortNearest: "नज़दीक पहले",
    clearFilters: "फ़िल्टर हटाएं",
    filters: "फ़िल्टर",
    noLocation: "दूरी और आसपास की लिस्टिंग देखने के लिए प्रोफ़ाइल में खेत की जगह जोड़ें।",
    activeListings: "चालू लिस्टिंग",
    nearbyListings: "आपके पास (50 कि.मी.)",
    myActive: "मेरी चालू लिस्टिंग",
    myViews: "मेरी लिस्टिंग पर व्यू",
    postsLeft: "आज {m} में से {n} पोस्ट बाकी",
    loadMore: "और देखें",
    showing: "{m} में से {n} दिख रहे हैं",
    emptyBrowse: "कोई लिस्टिंग नहीं मिली। फ़िल्टर हटाकर देखें, या सबसे पहले लिस्टिंग डालें।",
    emptyMine: "आपने अभी कुछ नहीं डाला है। उपज बेचने या औज़ार किराये पर देने के लिए “लिस्टिंग डालें” दबाएं।",
    loadError: "बाज़ार लोड नहीं हो सका। कृपया फिर कोशिश करें।",
    retry: "फिर कोशिश करें",
    negotiable: "मोलभाव संभव",
    fixedPrice: "तय कीमत",
    views: "व्यू",
    kmAway: "कि.मी. दूर",
    posted: "डाला गया",
    expires: "खत्म होगी",
    expired: "समय खत्म",
    sold: "बिक गया",
    closed: "बंद",
    active: "चालू",
    yours: "आपकी लिस्टिंग",
    seller: "विक्रेता",
    buyer: "खरीदार",
    quantity: "मात्रा",
    description: "विवरण",
    call: "कॉल करें",
    whatsapp: "व्हाट्सऐप",
    whatsappText: "नमस्ते, मैंने किसान साथी पर आपकी लिस्टिंग “{t}” देखी। क्या यह अभी उपलब्ध है?",
    edit: "बदलें",
    markSold: "बिक गया",
    close: "लिस्टिंग बंद करें",
    reopen: "फिर से चालू करें",
    delete: "हटाएं",
    deleteConfirm: "यह लिस्टिंग हमेशा के लिए हटाएं?",
    closeModal: "बंद करें",
    fairLow: "मंडी भाव से कम",
    fairFair: "सही भाव",
    fairHigh: "मंडी भाव से ज़्यादा",
    fairDetail: "{c} का मंडी मॉडल भाव: ₹{r}/क्विंटल। यह मांग: ₹{a}/क्विंटल ({d}%)।",
    fairSourceRef: "संदर्भ भाव",
    fairSourceLive: "हाल का मंडी डेटा",
    formNew: "नई लिस्टिंग डालें",
    formEdit: "लिस्टिंग बदलें",
    type: "आप क्या करना चाहते हैं?",
    typeSell: "उपज बेचें",
    typeRent: "औज़ार किराये पर दें",
    typeBuy: "कुछ खरीदें",
    listingTitle: "शीर्षक",
    titlePlaceholderSell: "जैसे शरबती गेहूं, साफ़ और सूखा",
    titlePlaceholderRent: "जैसे रोटावेटर के साथ ट्रैक्टर किराये पर",
    titlePlaceholderBuy: "जैसे प्रमाणित चना बीज चाहिए",
    category: "श्रेणी",
    itemName: "फसल / औज़ार का नाम",
    itemPlaceholder: "जैसे गेहूं (शरबती) / महिंद्रा 575 DI",
    qty: "मात्रा (वैकल्पिक)",
    unit: "इकाई",
    price: "कीमत (₹)",
    priceUnit: "कीमत प्रति",
    budget: "बजट (₹)",
    isNegotiable: "कीमत में मोलभाव हो सकता है",
    phone: "संपर्क फ़ोन",
    phoneHint: "खाली छोड़ें तो आपका रजिस्टर्ड मोबाइल दिखेगा।",
    details: "विवरण (वैकल्पिक)",
    detailsPlaceholder: "किस्म, गुणवत्ता, नमी, उठाने की जगह, कब उपलब्ध...",
    photo: "फ़ोटो (वैकल्पिक)",
    addPhoto: "फ़ोटो जोड़ें",
    changePhoto: "फ़ोटो बदलें",
    removePhoto: "फ़ोटो हटाएं",
    compressing: "फ़ोटो छोटी की जा रही है...",
    photoError: "यह फ़ोटो नहीं पढ़ी जा सकी। दूसरी फ़ोटो आज़माएं।",
    duration: "लिस्टिंग कितने दिन खुली रहे",
    days: "दिन",
    submitNew: "लिस्टिंग डालें",
    submitEdit: "बदलाव सहेजें",
    saving: "सहेजा जा रहा है...",
    cancel: "रद्द करें",
    titleRequired: "कृपया शीर्षक लिखें (कम से कम 3 अक्षर)।",
    itemRequired: "कृपया फसल या औज़ार का नाम लिखें।",
    priceRequired: "0 से ज़्यादा कीमत लिखें।",
    phoneInvalid: "सही 10 अंकों का मोबाइल नंबर लिखें।",
    qtyUnitBoth: "मात्रा की इकाई चुनें।",
    location: "जगह",
    locationHint: "आपकी प्रोफ़ाइल से गांव और ज़िला दिखाया जाता है। सटीक जगह कभी साझा नहीं होती।",
  },
} as const;

export type MarketStrings = (typeof marketStrings)[Lang];

export const CATEGORY_META: Record<
  string,
  { en: string; hi: string; icon: LucideIcon; color: string }
> = {
  grains: { en: "Grains", hi: "अनाज", icon: Wheat, color: "#ca8a04" },
  pulses: { en: "Pulses", hi: "दालें", icon: Bean, color: "#a16207" },
  vegetables: { en: "Vegetables", hi: "सब्ज़ियां", icon: Carrot, color: "#16a34a" },
  fruits: { en: "Fruits", hi: "फल", icon: Cherry, color: "#e11d48" },
  oilseeds: { en: "Oilseeds", hi: "तिलहन", icon: Droplet, color: "#d97706" },
  spices: { en: "Spices", hi: "मसाले", icon: Flame, color: "#dc2626" },
  dairy: { en: "Dairy", hi: "दूध / डेयरी", icon: Milk, color: "#0ea5e9" },
  seeds: { en: "Seeds", hi: "बीज", icon: Sprout, color: "#059669" },
  tractor: { en: "Tractor", hi: "ट्रैक्टर", icon: Tractor, color: "#b91c1c" },
  harvester: { en: "Harvester", hi: "हार्वेस्टर", icon: Combine, color: "#7c3aed" },
  sprayer: { en: "Sprayer", hi: "स्प्रेयर", icon: SprayCan, color: "#0891b2" },
  pump: { en: "Pump", hi: "पंप", icon: Droplet, color: "#2563eb" },
  tools: { en: "Tools", hi: "औज़ार", icon: Hammer, color: "#475569" },
  other: { en: "Other", hi: "अन्य", icon: Package, color: "#64748b" },
};

export const PRODUCE_CATEGORIES = [
  "grains",
  "pulses",
  "vegetables",
  "fruits",
  "oilseeds",
  "spices",
  "dairy",
  "seeds",
];
export const EQUIPMENT_CATEGORIES = ["tractor", "harvester", "sprayer", "pump", "tools"];

export const UNIT_LABELS: Record<string, { en: string; hi: string }> = {
  qtl: { en: "quintal", hi: "क्विंटल" },
  kg: { en: "kg", hi: "किलो" },
  ton: { en: "tonne", hi: "टन" },
  litre: { en: "litre", hi: "लीटर" },
  dozen: { en: "dozen", hi: "दर्जन" },
  piece: { en: "piece", hi: "नग" },
  acre: { en: "acre", hi: "एकड़" },
  unit: { en: "unit", hi: "यूनिट" },
};

export const PRICE_UNIT_LABELS: Record<string, { en: string; hi: string }> = {
  per_qtl: { en: "/ quintal", hi: "/ क्विंटल" },
  per_kg: { en: "/ kg", hi: "/ किलो" },
  per_litre: { en: "/ litre", hi: "/ लीटर" },
  per_day: { en: "/ day", hi: "/ दिन" },
  per_hour: { en: "/ hour", hi: "/ घंटा" },
  per_acre: { en: "/ acre", hi: "/ एकड़" },
  fixed: { en: "total", hi: "कुल" },
};

export const PRICE_UNITS_BY_TYPE: Record<string, string[]> = {
  sell_produce: ["per_qtl", "per_kg", "per_litre", "per_acre", "fixed"],
  rent_equipment: ["per_hour", "per_day", "per_acre", "fixed"],
  buy_request: ["per_qtl", "per_kg", "per_litre", "per_day", "per_hour", "per_acre", "fixed"],
};

export function categoryLabel(key: string, lang: Lang): string {
  return CATEGORY_META[key]?.[lang] ?? key;
}

export function categoryIcon(key: string): LucideIcon {
  return CATEGORY_META[key]?.icon ?? Nut;
}

export function categoryColor(key: string): string {
  return CATEGORY_META[key]?.color ?? "#64748b";
}

export function unitLabel(key: string | null, lang: Lang): string {
  if (!key) return "";
  return UNIT_LABELS[key]?.[lang] ?? key;
}

export function priceUnitLabel(key: string, lang: Lang): string {
  return PRICE_UNIT_LABELS[key]?.[lang] ?? key;
}

export function rupees(n: number): string {
  return `₹${Math.round(n).toLocaleString("en-IN")}`;
}

/** "3 hours ago" style label using the browser's Intl support. */
export function timeAgo(iso: string, lang: Lang): string {
  const then = new Date(iso).getTime();
  if (Number.isNaN(then)) return "";
  const diffSec = Math.round((then - Date.now()) / 1000);
  const rtf = new Intl.RelativeTimeFormat(lang === "hi" ? "hi-IN" : "en-IN", {
    numeric: "auto",
  });
  const abs = Math.abs(diffSec);
  if (abs < 60) return rtf.format(diffSec, "second");
  if (abs < 3600) return rtf.format(Math.round(diffSec / 60), "minute");
  if (abs < 86400) return rtf.format(Math.round(diffSec / 3600), "hour");
  if (abs < 86400 * 30) return rtf.format(Math.round(diffSec / 86400), "day");
  return rtf.format(Math.round(diffSec / (86400 * 30)), "month");
}

export function placeLabel(parts: Array<string | null | undefined>): string {
  return parts.filter(Boolean).join(", ");
}
