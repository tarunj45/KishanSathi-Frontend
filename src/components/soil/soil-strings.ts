/**
 * Bilingual UI strings for the Soil Health Analyzer. Agronomy text (advice,
 * amendments, schedule) arrives already translated from the backend
 * (`*_hi` fields); this file only covers the screen chrome.
 */

export const soilStrings = {
  en: {
    title: "Soil health & fertilizer",
    subtitle:
      "Enter your Soil Health Card values to get a score, fertilizer plan and cost.",
    testsSaved: "tests saved",
    tabAnalyze: "Analyze",
    tabSaved: "Saved tests",
    tabTrend: "Trend",

    formTitle: "Soil test values",
    formEditTitle: "Edit soil test",
    formHint:
      "Copy the numbers from your Soil Health Card. Tap ⓘ to learn what each one means.",
    example: "Example values",
    clear: "Clear",
    groupDetails: "Field details",
    groupPrimary: "Main nutrients",
    groupSecondary: "Soil condition",
    groupMicro: "Micronutrients (optional)",
    microHint: "Leave blank if your lab did not test these.",
    fieldName: "Field / plot name",
    fieldNamePh: "e.g. North field",
    sampleDate: "Sample date",
    labName: "Lab name (optional)",
    labNamePh: "e.g. District Soil Testing Lab",
    area: "Area (acres)",
    crop: "Crop you plan to sow",
    cropNone: "— Select crop —",
    notes: "Notes (optional)",
    notesPh: "e.g. Sample taken after wheat harvest",
    analyze: "Analyze now",
    analyzing: "Analyzing...",
    save: "Save test",
    saveChanges: "Save changes",
    saving: "Saving...",
    cancelEdit: "Cancel edit",
    required: "Please fill N, P, K, pH, EC and organic carbon.",
    fieldRequired: "Enter a field / plot name to save the test.",
    saved: "Soil test saved.",

    resultTitle: "Soil health report",
    emptyResult:
      "Fill in your soil test values and tap “Analyze now” — or try “Example values” to see a demo report.",
    score: "Soil health score",
    grade: "Grade",
    parameters: "Parameter-wise status",
    low: "Low",
    medium: "Medium",
    high: "High",
    plan: "Fertilizer plan",
    planFor: "for",
    acres: "acre",
    noCrop: "Select a crop above to get a fertilizer plan with bags and cost.",
    recommended: "Recommended (kg/ha)",
    adjusted: "Adjusted for your soil (kg/ha)",
    totalNeed: "Total for your field (kg)",
    soilWas: "soil",
    thProduct: "Product",
    thPerAcre: "kg / acre",
    thTotal: "Total kg",
    thBags: "Bags",
    thCost: "Cost",
    totalCost: "Total (indicative)",
    perAcre: "per acre",
    schedule: "When to apply",
    day: "Day",
    amendments: "Soil improvement",
    noAmendments: "No special amendments needed.",
    priority: { high: "Do first", medium: "Recommended", low: "Good practice" },
    suitable: "Crops that suit this soil",
    noSuitable: "No common crop fits these values well — consult your KVK.",
    fit: { excellent: "Excellent fit", good: "Good fit" },
    season: {
      kharif: "Kharif",
      rabi: "Rabi",
      zaid: "Zaid",
      annual: "Annual",
    } as Record<string, string>,

    savedTitle: "Saved soil tests",
    savedEmpty: "No saved tests yet. Analyze a soil test and tap “Save test”.",
    view: "View report",
    edit: "Edit",
    del: "Delete",
    deleteConfirm: "Delete this soil test?",

    trendTitle: "How your soil is changing",
    trendHint: "Compare tests from the same field over seasons.",
    trendNeedTwo: "Save at least 2 soil tests to see the trend.",
    allFields: "All fields",
    first: "First",
    latest: "Latest",
    improved: "Improved",
    declined: "Declined",
    stable: "No change",
    scoreLine: "Score",

    loadError: "Could not load soil data. Please try again.",
    signIn: "Please sign in to use the soil analyzer.",
    indicative: "Indicative",
  },
  hi: {
    title: "मिट्टी स्वास्थ्य और उर्वरक",
    subtitle:
      "अपने मृदा स्वास्थ्य कार्ड के मान भरें और स्कोर, उर्वरक योजना व खर्च जानें।",
    testsSaved: "जाँच सहेजी गईं",
    tabAnalyze: "विश्लेषण",
    tabSaved: "सहेजी जाँच",
    tabTrend: "बदलाव",

    formTitle: "मिट्टी जाँच के मान",
    formEditTitle: "मिट्टी जाँच बदलें",
    formHint:
      "अपने मृदा स्वास्थ्य कार्ड से अंक भरें। हर मान का मतलब जानने के लिए ⓘ दबाएँ।",
    example: "उदाहरण मान",
    clear: "साफ़ करें",
    groupDetails: "खेत की जानकारी",
    groupPrimary: "मुख्य पोषक तत्व",
    groupSecondary: "मिट्टी की दशा",
    groupMicro: "सूक्ष्म पोषक तत्व (वैकल्पिक)",
    microHint: "अगर लैब ने इनकी जाँच नहीं की तो खाली छोड़ दें।",
    fieldName: "खेत / प्लॉट का नाम",
    fieldNamePh: "जैसे उत्तर वाला खेत",
    sampleDate: "नमूना तारीख",
    labName: "लैब का नाम (वैकल्पिक)",
    labNamePh: "जैसे ज़िला मृदा परीक्षण प्रयोगशाला",
    area: "क्षेत्रफल (एकड़)",
    crop: "बोई जाने वाली फसल",
    cropNone: "— फसल चुनें —",
    notes: "टिप्पणी (वैकल्पिक)",
    notesPh: "जैसे गेहूँ कटाई के बाद नमूना लिया",
    analyze: "अभी जाँचें",
    analyzing: "जाँच हो रही है...",
    save: "जाँच सहेजें",
    saveChanges: "बदलाव सहेजें",
    saving: "सहेजा जा रहा है...",
    cancelEdit: "बदलाव रद्द करें",
    required: "कृपया N, P, K, pH, EC और जैविक कार्बन भरें।",
    fieldRequired: "जाँच सहेजने के लिए खेत / प्लॉट का नाम भरें।",
    saved: "मिट्टी जाँच सहेज ली गई।",

    resultTitle: "मिट्टी स्वास्थ्य रिपोर्ट",
    emptyResult:
      "मिट्टी जाँच के मान भरें और “अभी जाँचें” दबाएँ — या डेमो रिपोर्ट देखने के लिए “उदाहरण मान” आज़माएँ।",
    score: "मिट्टी स्वास्थ्य स्कोर",
    grade: "ग्रेड",
    parameters: "हर मान की स्थिति",
    low: "कम",
    medium: "मध्यम",
    high: "अधिक",
    plan: "उर्वरक योजना",
    planFor: "के लिए",
    acres: "एकड़",
    noCrop: "बोरी और खर्च के साथ उर्वरक योजना पाने के लिए ऊपर फसल चुनें।",
    recommended: "अनुशंसित (किलो/हेक्टेयर)",
    adjusted: "आपकी मिट्टी के अनुसार (किलो/हेक्टेयर)",
    totalNeed: "आपके खेत के लिए कुल (किलो)",
    soilWas: "मिट्टी",
    thProduct: "उर्वरक",
    thPerAcre: "किलो / एकड़",
    thTotal: "कुल किलो",
    thBags: "बोरी",
    thCost: "खर्च",
    totalCost: "कुल (अनुमानित)",
    perAcre: "प्रति एकड़",
    schedule: "कब डालें",
    day: "दिन",
    amendments: "मिट्टी सुधार",
    noAmendments: "किसी विशेष सुधारक की ज़रूरत नहीं।",
    priority: { high: "पहले करें", medium: "सुझाया गया", low: "अच्छी आदत" },
    suitable: "इस मिट्टी के लिए उपयुक्त फसलें",
    noSuitable: "कोई आम फसल इन मानों पर ठीक नहीं बैठती — अपने केवीके से सलाह लें।",
    fit: { excellent: "बहुत उपयुक्त", good: "उपयुक्त" },
    season: {
      kharif: "खरीफ",
      rabi: "रबी",
      zaid: "ज़ायद",
      annual: "वार्षिक",
    } as Record<string, string>,

    savedTitle: "सहेजी गई मिट्टी जाँच",
    savedEmpty: "अभी कोई जाँच सहेजी नहीं गई। मिट्टी जाँचें और “जाँच सहेजें” दबाएँ।",
    view: "रिपोर्ट देखें",
    edit: "बदलें",
    del: "हटाएँ",
    deleteConfirm: "यह मिट्टी जाँच हटाएँ?",

    trendTitle: "आपकी मिट्टी कैसे बदल रही है",
    trendHint: "एक ही खेत की अलग-अलग मौसम की जाँच की तुलना करें।",
    trendNeedTwo: "बदलाव देखने के लिए कम से कम 2 मिट्टी जाँच सहेजें।",
    allFields: "सभी खेत",
    first: "पहली",
    latest: "नवीनतम",
    improved: "सुधरा",
    declined: "घटा",
    stable: "कोई बदलाव नहीं",
    scoreLine: "स्कोर",

    loadError: "मिट्टी का डेटा लोड नहीं हो सका। कृपया फिर कोशिश करें।",
    signIn: "मिट्टी विश्लेषक इस्तेमाल करने के लिए कृपया साइन इन करें।",
    indicative: "अनुमानित",
  },
};

export type SoilStrings = (typeof soilStrings)["en"];

/** Form fields grouped as on the Soil Health Card, with bilingual tooltips. */
export interface SoilFieldDef {
  key:
    | "nitrogen"
    | "phosphorus"
    | "potassium"
    | "ph"
    | "ec"
    | "organicCarbon"
    | "sulphur"
    | "zinc"
    | "iron"
    | "manganese"
    | "copper"
    | "boron";
  label: { en: string; hi: string };
  unit: string;
  step: string;
  max: number;
  tip: { en: string; hi: string };
}

export const PRIMARY_FIELDS: SoilFieldDef[] = [
  {
    key: "nitrogen",
    label: { en: "Nitrogen (N)", hi: "नाइट्रोजन (N)" },
    unit: "kg/ha",
    step: "1",
    max: 2000,
    tip: {
      en: "Makes leaves green and plants grow. Normal is 280–560 kg/ha.",
      hi: "पत्तियाँ हरी और पौधा बढ़ाता है। सामान्य 280–560 किलो/हेक्टेयर।",
    },
  },
  {
    key: "phosphorus",
    label: { en: "Phosphorus (P)", hi: "फॉस्फोरस (P)" },
    unit: "kg/ha",
    step: "0.1",
    max: 500,
    tip: {
      en: "Builds roots and grains. Normal is 10–25 kg/ha.",
      hi: "जड़ें और दाने बनाता है। सामान्य 10–25 किलो/हेक्टेयर।",
    },
  },
  {
    key: "potassium",
    label: { en: "Potassium (K)", hi: "पोटाश (K)" },
    unit: "kg/ha",
    step: "1",
    max: 3000,
    tip: {
      en: "Gives strength against disease and drought. Normal is 110–280 kg/ha.",
      hi: "रोग और सूखे से लड़ने की ताकत देता है। सामान्य 110–280 किलो/हेक्टेयर।",
    },
  },
];

export const SECONDARY_FIELDS: SoilFieldDef[] = [
  {
    key: "ph",
    label: { en: "pH", hi: "pH" },
    unit: "",
    step: "0.1",
    max: 11,
    tip: {
      en: "Below 6.5 = sour (acidic), above 7.5 = alkaline. 6.5–7.5 is best.",
      hi: "6.5 से कम = खट्टी (अम्लीय), 7.5 से ज़्यादा = क्षारीय। 6.5–7.5 सबसे अच्छा।",
    },
  },
  {
    key: "ec",
    label: { en: "EC (salts)", hi: "EC (लवण)" },
    unit: "dS/m",
    step: "0.01",
    max: 20,
    tip: {
      en: "Amount of salt in soil. Below 1 is safe for all crops.",
      hi: "मिट्टी में नमक की मात्रा। 1 से कम सभी फसलों के लिए सुरक्षित।",
    },
  },
  {
    key: "organicCarbon",
    label: { en: "Organic carbon", hi: "जैविक कार्बन" },
    unit: "%",
    step: "0.01",
    max: 10,
    tip: {
      en: "Shows manure/humus in soil. Above 0.75% is good, below 0.5% is poor.",
      hi: "मिट्टी में खाद/ह्यूमस। 0.75% से ऊपर अच्छा, 0.5% से कम कमज़ोर।",
    },
  },
];

export const MICRO_FIELDS: SoilFieldDef[] = [
  {
    key: "sulphur",
    label: { en: "Sulphur (S)", hi: "गंधक (S)" },
    unit: "ppm",
    step: "0.1",
    max: 500,
    tip: { en: "Needed for oil in oilseeds. Deficient below 10 ppm.", hi: "तिलहन में तेल के लिए। 10 ppm से कम = कमी।" },
  },
  {
    key: "zinc",
    label: { en: "Zinc (Zn)", hi: "जिंक (Zn)" },
    unit: "ppm",
    step: "0.01",
    max: 100,
    tip: { en: "Prevents 'khaira' in paddy. Deficient below 0.6 ppm.", hi: "धान में खैरा रोग रोकता है। 0.6 ppm से कम = कमी।" },
  },
  {
    key: "iron",
    label: { en: "Iron (Fe)", hi: "लोहा (Fe)" },
    unit: "ppm",
    step: "0.1",
    max: 500,
    tip: { en: "Keeps young leaves green. Deficient below 4.5 ppm.", hi: "नई पत्तियाँ हरी रखता है। 4.5 ppm से कम = कमी।" },
  },
  {
    key: "manganese",
    label: { en: "Manganese (Mn)", hi: "मैंगनीज़ (Mn)" },
    unit: "ppm",
    step: "0.1",
    max: 500,
    tip: { en: "Helps leaves make food. Deficient below 2 ppm.", hi: "पत्तियों को भोजन बनाने में मदद। 2 ppm से कम = कमी।" },
  },
  {
    key: "copper",
    label: { en: "Copper (Cu)", hi: "तांबा (Cu)" },
    unit: "ppm",
    step: "0.01",
    max: 100,
    tip: { en: "Needed in tiny amounts for grain setting. Deficient below 0.2 ppm.", hi: "दाने बनने के लिए बहुत थोड़ा चाहिए। 0.2 ppm से कम = कमी।" },
  },
  {
    key: "boron",
    label: { en: "Boron (B)", hi: "बोरॉन (B)" },
    unit: "ppm",
    step: "0.01",
    max: 50,
    tip: { en: "Helps flowers turn into fruit. Deficient below 0.5 ppm.", hi: "फूल से फल बनने में मदद। 0.5 ppm से कम = कमी।" },
  },
];
