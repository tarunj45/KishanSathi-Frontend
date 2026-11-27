import type { LenderType, LoanType } from "@/lib/loan-client";
import type { Lang } from "@/lib/use-language";

/* ------------------------------------------------------------------ */
/* Translations shared by every loan component                         */
/* ------------------------------------------------------------------ */

export const loanStrings = {
  en: {
    title: "Loan & EMI calculator",
    subtitle:
      "See what a farm loan really costs — monthly EMI, Kisan Credit Card or harvest-linked repayment.",
    loanType: "Repayment type",
    typeLabels: {
      emi: "Monthly EMI",
      kcc: "Kisan Credit Card",
      seasonal: "Harvest instalments",
    } as Record<LoanType, string>,
    typeHints: {
      emi: "Equal payment every month (tractor, vehicle, land development).",
      kcc: "Crop loan repaid in one go after harvest. 4% effective if paid on time.",
      seasonal: "Pay only in the months you sell your crop.",
    } as Record<LoanType, string>,
    principal: "Loan amount",
    rate: "Interest rate (per year)",
    bankRate: "Bank rate above KCC limit",
    tenure: "Tenure",
    months: "months",
    monthsShort: "mo",
    years: "yrs",
    startDate: "Loan start date",
    harvestMonths: "Harvest months (when you will pay)",
    harvestHint: "Typical: April after Rabi, November after Kharif.",
    kccSettings: "KCC settings",
    kccRate: "KCC rate",
    kccIncentive: "Prompt-repayment incentive",
    kccLimit: "Subvention limit",
    promptRepay: "I will repay on time",
    promptRepayHint: "On-time repayment earns the 3% incentive.",
    reset: "Reset",
    calculating: "Calculating...",
    calcError: "Could not calculate. Please check the values.",
    perPayment: "Payment",
    firstPayment: "First payment",
    largestPayment: "Largest payment",
    totalInterest: "Total interest",
    totalPaid: "Total to repay",
    effectiveRate: "Effective rate",
    payments: "payments",
    on: "on",
    chartTitle: "Principal vs interest over time",
    chartHintMonth: "Paid each month · line shows balance still owed",
    chartHintYear: "Grouped by year · line shows balance still owed",
    principalPart: "Principal",
    interestPart: "Interest",
    balance: "Balance",
    compareTitle: "Compare repayment options",
    compareHint: "Same amount, same start date — which costs you less?",
    cheapest: "Cheapest",
    notAvailable: "Not available",
    current: "Selected",
    useThis: "Use this",
    scheduleTitle: "Repayment schedule",
    scheduleHint: "Months with no payment are hidden unless you show all.",
    showAll: "Show all months",
    showPayments: "Only payment months",
    thNo: "#",
    thDate: "Date",
    thOpening: "Opening",
    thInterest: "Interest",
    thPrincipal: "Principal",
    thPayment: "Payment",
    thClosing: "Closing",
    noPayment: "accrues",
    showMore: "Show more",
    saveTitle: "Save this loan",
    updateTitle: "Update saved loan",
    saveHint: "Track it with next due date and outstanding balance.",
    planName: "Loan name",
    planNamePlaceholder: "e.g. KCC Rabi 2026 – SBI",
    lenderType: "Lender",
    lenderLabels: {
      bank: "Bank",
      cooperative: "Cooperative",
      nbfc: "NBFC",
      other: "Other",
    } as Record<LenderType, string>,
    lenderName: "Lender name (optional)",
    lenderNamePlaceholder: "e.g. Punjab National Bank",
    notes: "Notes (optional)",
    save: "Save loan",
    update: "Update loan",
    saving: "Saving...",
    cancelEdit: "Cancel editing",
    nameError: "Give the loan a name.",
    saved: "Loan saved.",
    myLoans: "My loans",
    myLoansHint: "Outstanding balance and next due date, worked out for today.",
    noLoans: "No saved loans yet. Calculate a loan above and save it to track repayments.",
    outstanding: "Outstanding",
    nextDue: "Next due",
    totalBorrowed: "Total borrowed",
    interestBurden: "Interest burden",
    interestLeft: "still to pay",
    activeLoans: "active loans",
    closed: "Closed",
    ends: "Ends",
    paidSoFar: "Paid so far",
    edit: "Edit",
    delete: "Delete",
    deleteConfirm: "Delete this saved loan?",
    upcoming: "Upcoming payments",
    loadError: "Could not load your loans. Please try again.",
    retry: "Try again",
    disclaimer:
      "Indicative calculation. Actual rates, charges and KCC limits depend on your bank — check your sanction letter.",
  },
  hi: {
    title: "ऋण व EMI कैलकुलेटर",
    subtitle:
      "देखें खेती का ऋण असल में कितना पड़ता है — मासिक EMI, किसान क्रेडिट कार्ड या कटाई पर भुगतान।",
    loanType: "भुगतान का तरीका",
    typeLabels: {
      emi: "मासिक EMI",
      kcc: "किसान क्रेडिट कार्ड",
      seasonal: "कटाई पर किस्त",
    } as Record<LoanType, string>,
    typeHints: {
      emi: "हर महीने बराबर किस्त (ट्रैक्टर, वाहन, भूमि सुधार)।",
      kcc: "फसल ऋण, कटाई के बाद एक बार में चुकाएं। समय पर चुकाने पर 4% असल ब्याज।",
      seasonal: "केवल उन्हीं महीनों में भुगतान जब फसल बिकती है।",
    } as Record<LoanType, string>,
    principal: "ऋण राशि",
    rate: "ब्याज दर (सालाना)",
    bankRate: "KCC सीमा से ऊपर बैंक दर",
    tenure: "अवधि",
    months: "महीने",
    monthsShort: "मा.",
    years: "साल",
    startDate: "ऋण शुरू होने की तारीख",
    harvestMonths: "कटाई के महीने (जब आप भुगतान करेंगे)",
    harvestHint: "आमतौर पर: रबी के बाद अप्रैल, खरीफ के बाद नवंबर।",
    kccSettings: "KCC सेटिंग",
    kccRate: "KCC दर",
    kccIncentive: "समय पर भुगतान प्रोत्साहन",
    kccLimit: "छूट सीमा",
    promptRepay: "मैं समय पर चुकाऊंगा",
    promptRepayHint: "समय पर चुकाने पर 3% प्रोत्साहन मिलता है।",
    reset: "रीसेट करें",
    calculating: "गणना हो रही है...",
    calcError: "गणना नहीं हो सकी। कृपया मान जाँचें।",
    perPayment: "किस्त",
    firstPayment: "पहली किस्त",
    largestPayment: "सबसे बड़ी किस्त",
    totalInterest: "कुल ब्याज",
    totalPaid: "कुल चुकाना",
    effectiveRate: "असल दर",
    payments: "भुगतान",
    on: "को",
    chartTitle: "समय के साथ मूलधन और ब्याज",
    chartHintMonth: "हर महीने भुगतान · रेखा बाकी कर्ज़ दिखाती है",
    chartHintYear: "साल अनुसार · रेखा बाकी कर्ज़ दिखाती है",
    principalPart: "मूलधन",
    interestPart: "ब्याज",
    balance: "बाकी",
    compareTitle: "भुगतान विकल्पों की तुलना",
    compareHint: "समान राशि, समान तारीख — किसमें कम खर्च?",
    cheapest: "सबसे सस्ता",
    notAvailable: "उपलब्ध नहीं",
    current: "चुना हुआ",
    useThis: "यह चुनें",
    scheduleTitle: "भुगतान तालिका",
    scheduleHint: "बिना भुगतान वाले महीने छिपे हैं, जब तक आप सभी न दिखाएं।",
    showAll: "सभी महीने दिखाएं",
    showPayments: "केवल भुगतान वाले महीने",
    thNo: "क्र.",
    thDate: "तारीख",
    thOpening: "शुरुआती बाकी",
    thInterest: "ब्याज",
    thPrincipal: "मूलधन",
    thPayment: "भुगतान",
    thClosing: "अंतिम बाकी",
    noPayment: "जुड़ता है",
    showMore: "और दिखाएं",
    saveTitle: "यह ऋण सहेजें",
    updateTitle: "सहेजा ऋण अपडेट करें",
    saveHint: "अगली किस्त की तारीख और बाकी राशि के साथ ट्रैक करें।",
    planName: "ऋण का नाम",
    planNamePlaceholder: "जैसे KCC रबी 2026 – SBI",
    lenderType: "ऋणदाता",
    lenderLabels: {
      bank: "बैंक",
      cooperative: "सहकारी समिति",
      nbfc: "NBFC",
      other: "अन्य",
    } as Record<LenderType, string>,
    lenderName: "ऋणदाता का नाम (वैकल्पिक)",
    lenderNamePlaceholder: "जैसे पंजाब नेशनल बैंक",
    notes: "टिप्पणी (वैकल्पिक)",
    save: "ऋण सहेजें",
    update: "ऋण अपडेट करें",
    saving: "सहेजा जा रहा है...",
    cancelEdit: "बदलाव रद्द करें",
    nameError: "ऋण को एक नाम दें।",
    saved: "ऋण सहेजा गया।",
    myLoans: "मेरे ऋण",
    myLoansHint: "आज की तारीख के अनुसार बाकी राशि और अगली किस्त।",
    noLoans: "अभी कोई ऋण सहेजा नहीं है। ऊपर गणना करें और भुगतान ट्रैक करने के लिए सहेजें।",
    outstanding: "बाकी राशि",
    nextDue: "अगली किस्त",
    totalBorrowed: "कुल उधार",
    interestBurden: "ब्याज का बोझ",
    interestLeft: "अभी चुकाना है",
    activeLoans: "चालू ऋण",
    closed: "बंद",
    ends: "समाप्ति",
    paidSoFar: "अब तक चुकाया",
    edit: "बदलें",
    delete: "हटाएं",
    deleteConfirm: "यह सहेजा ऋण हटाएं?",
    upcoming: "आने वाले भुगतान",
    loadError: "आपके ऋण लोड नहीं हो सके। कृपया फिर से कोशिश करें।",
    retry: "फिर कोशिश करें",
    disclaimer:
      "सांकेतिक गणना। असल दरें, शुल्क और KCC सीमा आपके बैंक पर निर्भर हैं — स्वीकृति पत्र देखें।",
  },
};

export type LoanStrings = (typeof loanStrings)["en"];

export const MONTH_SHORT: Record<Lang, string[]> = {
  en: ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"],
  hi: ["जन", "फ़र", "मार्च", "अप्रै", "मई", "जून", "जुला", "अग", "सित", "अक्टू", "नव", "दिस"],
};

export const TYPE_COLORS: Record<LoanType, string> = {
  emi: "#0ea5e9",
  kcc: "#16a34a",
  seasonal: "#f59e0b",
};

export function rupees(n: number): string {
  return `₹${Math.round(n).toLocaleString("en-IN")}`;
}

/** Compact Indian format: ₹4.5L, ₹1.2Cr, ₹85K. */
export function rupeesShort(n: number): string {
  const a = Math.abs(n);
  if (a >= 1e7) return `₹${(n / 1e7).toFixed(a >= 1e8 ? 0 : 1)}Cr`;
  if (a >= 1e5) return `₹${(n / 1e5).toFixed(a >= 1e6 ? 0 : 1)}L`;
  if (a >= 1e3) return `₹${Math.round(n / 1e3)}K`;
  return `₹${Math.round(n)}`;
}

export function formatDate(iso: string | null, lang: Lang): string {
  if (!iso) return "—";
  const d = new Date(`${iso.slice(0, 10)}T00:00:00`);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString(lang === "hi" ? "hi-IN" : "en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export function todayISO(): string {
  const d = new Date();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${m}-${day}`;
}
