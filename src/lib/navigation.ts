import {
  BellRing,
  BookOpen,
  Calculator,
  CalendarDays,
  CloudSun,
  Droplets,
  FlaskConical,
  IndianRupee,
  LayoutDashboard,
  Mic,
  FileText,
  FlaskRound,
  HandCoins,
  Landmark,
  Map as MapIcon,
  MessagesSquare,
  ReceiptText,
  Settings,
  Store,
  ShieldAlert,
  Sprout,
  UserRoundCog,
} from "lucide-react";

import type { NavigationGroup, NavigationItem } from "@/lib/types";

export const primaryNavigation: NavigationItem[] = [
  {
    label: "Dashboard",
    href: "/dashboard",
    description: "Overview, alerts, and quick actions",
    icon: LayoutDashboard,
  },
  {
    label: "Crop Advisory",
    href: "/crop-recommendation",
    description: "Suggested crops by soil and season",
    icon: Sprout,
  },
  {
    label: "Weather Intelligence",
    href: "/weather-intelligence",
    description: "Forecasts, rainfall, and advisories",
    icon: CloudSun,
  },
  {
    label: "Irrigation Planning",
    href: "/irrigation-planning",
    description: "Watering schedule and soil status",
    icon: Droplets,
  },
  {
    label: "Crop Disease",
    href: "/disease-detection",
    description: "Upload symptoms or images later",
    icon: FlaskConical,
  },
  {
    label: "Market Prices",
    href: "/market-prices",
    description: "Current rates and price trend",
    icon: IndianRupee,
  },
  {
    label: "Voice Assistant",
    href: "/voice-assistant",
    description: "Hindi-friendly voice prompts",
    icon: Mic,
  },
  {
    label: "Expense Tracker",
    href: "/expense-tracker",
    description: "Input costs and category totals",
    icon: ReceiptText,
  },
  {
    label: "Profit Calculator",
    href: "/profit-calculator",
    description: "Yield, cost, and expected margin",
    icon: Calculator,
  },
  {
    label: "Crop Calendar",
    href: "/crop-calendar",
    description: "Sowing and harvest reminders",
    icon: CalendarDays,
  },
  {
    label: "Pest Alerts",
    href: "/pest-alerts",
    description: "Community warnings and outbreaks",
    icon: ShieldAlert,
  },
  {
    label: "Govt. Schemes",
    href: "/government-schemes",
    description: "Subsidies, eligibility, and how to apply",
    icon: Landmark,
  },
  {
    label: "Soil Health",
    href: "/soil-health",
    description: "Soil test analysis and fertilizer dose",
    icon: FlaskRound,
  },
  {
    label: "Farm Map",
    href: "/farm-map",
    description: "Field boundaries, mandis, and pest heatmap",
    icon: MapIcon,
  },
  {
    label: "Marketplace",
    href: "/marketplace",
    description: "Sell produce and rent equipment",
    icon: Store,
  },
  {
    label: "Community",
    href: "/community",
    description: "Ask questions and share farming tips",
    icon: MessagesSquare,
  },
  {
    label: "Loan & EMI",
    href: "/loan-calculator",
    description: "KCC loans and harvest-linked repayment",
    icon: HandCoins,
  },
  {
    label: "Reports",
    href: "/reports",
    description: "Download season reports as PDF",
    icon: FileText,
  },
  {
    label: "Notifications",
    href: "/notifications",
    description: "Actionable reminders and updates",
    icon: BellRing,
  },
  {
    label: "Profile",
    href: "/profile",
    description: "Farmer information and farm profile",
    icon: UserRoundCog,
  },
  {
    label: "Settings",
    href: "/settings",
    description: "Language, reminders, and privacy",
    icon: Settings,
  },
  {
    label: "Help & About",
    href: "/help",
    description: "How the advisory system works",
    icon: BookOpen,
  },
];

const byHref = (href: string): NavigationItem => {
  const item = primaryNavigation.find((entry) => entry.href === href);
  if (!item) throw new Error(`Unknown navigation route: ${href}`);
  return item;
};

export const navigationGroups: NavigationGroup[] = [
  {
    title: "Overview",
    items: [byHref("/dashboard")],
  },
  {
    title: "Advisory",
    items: [
      byHref("/crop-recommendation"),
      byHref("/weather-intelligence"),
      byHref("/irrigation-planning"),
      byHref("/disease-detection"),
      byHref("/soil-health"),
      byHref("/crop-calendar"),
      byHref("/pest-alerts"),
      byHref("/farm-map"),
    ],
  },
  {
    title: "Finance & Market",
    items: [
      byHref("/market-prices"),
      byHref("/marketplace"),
      byHref("/expense-tracker"),
      byHref("/profit-calculator"),
      byHref("/loan-calculator"),
      byHref("/government-schemes"),
      byHref("/reports"),
    ],
  },
  {
    title: "Assistant & Account",
    items: [
      byHref("/voice-assistant"),
      byHref("/community"),
      byHref("/notifications"),
      byHref("/profile"),
      byHref("/settings"),
    ],
  },
];

// Quick-access modules for the mobile bottom navigation bar.
export const mobileNavigation: NavigationItem[] = [
  byHref("/dashboard"),
  byHref("/weather-intelligence"),
  byHref("/market-prices"),
  byHref("/voice-assistant"),
  byHref("/notifications"),
];

export const utilityNavigation: NavigationItem[] = [
  {
    label: "Notifications",
    href: "/notifications",
    description: "Recent alerts",
    icon: BellRing,
  },
  {
    label: "Profile",
    href: "/profile",
    description: "Farmer account",
    icon: UserRoundCog,
  },
  {
    label: "Settings",
    href: "/settings",
    description: "Preferences",
    icon: Settings,
  },
];

export const authNavigation = [
  {
    label: "Login",
    href: "/?auth=login",
  },
  {
    label: "Sign up",
    href: "/?auth=signup",
  },
];

// Hindi labels for the navigation chrome, keyed by route / group title.
// Used by the sidebar and mobile bottom navigation to translate menu items.
export const navGroupTitlesHi: Record<string, string> = {
  Overview: "अवलोकन",
  Advisory: "सलाह",
  "Finance & Market": "वित्त और बाज़ार",
  "Assistant & Account": "सहायक और खाता",
};

export const navItemLabelsHi: Record<string, string> = {
  "/dashboard": "डैशबोर्ड",
  "/crop-recommendation": "फसल सलाह",
  "/weather-intelligence": "मौसम जानकारी",
  "/irrigation-planning": "सिंचाई योजना",
  "/disease-detection": "फसल रोग",
  "/market-prices": "बाज़ार भाव",
  "/voice-assistant": "वॉइस असिस्टेंट",
  "/expense-tracker": "खर्च ट्रैकर",
  "/profit-calculator": "लाभ कैलकुलेटर",
  "/crop-calendar": "फसल कैलेंडर",
  "/pest-alerts": "कीट चेतावनी",
  "/notifications": "सूचनाएँ",
  "/profile": "प्रोफ़ाइल",
  "/settings": "सेटिंग्स",
  "/help": "मदद और जानकारी",
  "/government-schemes": "सरकारी योजनाएँ",
  "/soil-health": "मिट्टी स्वास्थ्य",
  "/farm-map": "खेत का नक्शा",
  "/marketplace": "किसान बाज़ार",
  "/community": "किसान समुदाय",
  "/loan-calculator": "लोन और EMI",
  "/reports": "रिपोर्ट",
};

/** Returns the localized navigation label for a route. */
export function navLabel(href: string, fallback: string, lang: "en" | "hi") {
  return lang === "en" ? fallback : navItemLabelsHi[href] ?? fallback;
}
