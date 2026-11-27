import type { DashboardSummary, MarketPrice } from "@/lib/types";
import type { Lang } from "@/lib/use-language";
import type {
  NotificationCategory,
  NotificationTone,
  NotifyInput,
} from "@/lib/use-notifications";

/**
 * Turns the dashboard summary into the alert feed that greets the farmer when
 * the dashboard opens. Everything is derived on the client from data already
 * fetched, so no extra API call is needed.
 */

const feedStrings = {
  en: {
    rainTitle: "Rain expected",
    rainBody: (mm: number) => `About ${mm} mm of rain in the next 48 hours. Hold off on spraying.`,
    dryTitle: "Soil moisture is low",
    dryBody: (pct: number) => `Moisture is down to ${pct}%. Consider irrigating today.`,
    marketUpTitle: (crop: string) => `${crop} prices are up`,
    marketUpBody: (crop: string, pct: string, price: number, unit: string) =>
      `${crop} is up ${pct}% at ₹${price} ${unit}. Good window to sell.`,
    marketDownTitle: (crop: string) => `${crop} prices are down`,
    marketDownBody: (crop: string, pct: string, price: number, unit: string) =>
      `${crop} is down ${pct}% at ₹${price} ${unit}. You may want to wait.`,
    taskTitle: "Task due",
    alertTitle: "Farm alert",
  },
  hi: {
    rainTitle: "बारिश की संभावना",
    rainBody: (mm: number) => `अगले 48 घंटों में लगभग ${mm} मिमी बारिश। छिड़काव टालें।`,
    dryTitle: "मिट्टी की नमी कम है",
    dryBody: (pct: number) => `नमी ${pct}% रह गई है। आज सिंचाई करने पर विचार करें।`,
    marketUpTitle: (crop: string) => `${crop} के भाव बढ़े`,
    marketUpBody: (crop: string, pct: string, price: number, unit: string) =>
      `${crop} ${pct}% बढ़कर ₹${price} ${unit}। बेचने का अच्छा मौका।`,
    marketDownTitle: (crop: string) => `${crop} के भाव गिरे`,
    marketDownBody: (crop: string, pct: string, price: number, unit: string) =>
      `${crop} ${pct}% गिरकर ₹${price} ${unit}। थोड़ा रुकना ठीक रहेगा।`,
    taskTitle: "काम बाकी है",
    alertTitle: "खेत की चेतावनी",
  },
} as const;

/** Keyword buckets used to route a free-text alert to the right category. */
const categoryHints: Array<{
  category: NotificationCategory;
  tone: NotificationTone;
  href: string;
  keywords: string[];
}> = [
  {
    category: "weather",
    tone: "blue",
    href: "/weather-intelligence",
    keywords: ["rain", "storm", "wind", "heat", "weather", "बारिश", "वर्षा", "मौसम", "आंधी"],
  },
  {
    category: "pest",
    tone: "rose",
    href: "/pest-alerts",
    keywords: ["pest", "blight", "insect", "aphid", "disease", "fungus", "कीट", "रोग", "फफूंद"],
  },
  {
    category: "irrigation",
    tone: "blue",
    href: "/irrigation-planning",
    keywords: ["irrigat", "moisture", "water", "सिंचाई", "नमी", "पानी"],
  },
  {
    category: "market",
    tone: "amber",
    href: "/market-prices",
    keywords: ["price", "mandi", "market", "sell", "भाव", "मंडी", "बाज़ार", "बाजार"],
  },
  {
    category: "finance",
    tone: "amber",
    href: "/expense-tracker",
    keywords: ["expense", "cost", "profit", "खर्च", "लागत", "मुनाफ़ा"],
  },
];

function classifyAlert(text: string) {
  const haystack = text.toLowerCase();
  const match = categoryHints.find((hint) =>
    hint.keywords.some((keyword) => haystack.includes(keyword)),
  );
  return (
    match ?? {
      category: "system" as NotificationCategory,
      tone: "amber" as NotificationTone,
      href: "/notifications",
    }
  );
}

/** Picks the crop with the biggest absolute price move. */
function biggestMover(prices: MarketPrice[]): MarketPrice | null {
  if (prices.length === 0) return null;
  return prices.reduce((best, current) =>
    Math.abs(current.changePct) > Math.abs(best.changePct) ? current : best,
  );
}

function slug(text: string) {
  return text.toLowerCase().replace(/[^a-z0-9\u0900-\u097F]+/g, "-").slice(0, 48);
}

export function buildDashboardNotifications(
  summary: DashboardSummary,
  lang: Lang,
  limit = 4,
): NotifyInput[] {
  const t = feedStrings[lang];
  const feed: NotifyInput[] = [];

  // 1. Rain in the next 48 hours.
  const rain = summary.currentWeather.rainNext48h;
  if (typeof rain === "number" && rain > 0) {
    feed.push({
      title: t.rainTitle,
      message: t.rainBody(Math.round(rain)),
      category: "weather",
      tone: "blue",
      href: "/weather-intelligence",
      dedupeKey: "weather-rain-48h",
    });
  }

  // 2. Low soil moisture.
  const moisture = summary.currentWeather.soilMoisture;
  if (typeof moisture === "number" && moisture > 0 && moisture < 40) {
    feed.push({
      title: t.dryTitle,
      message: t.dryBody(Math.round(moisture)),
      category: "irrigation",
      tone: "amber",
      href: "/irrigation-planning",
      dedupeKey: "irrigation-low-moisture",
    });
  }

  // 3. Backend alerts, routed by keyword.
  summary.alerts.forEach((alert) => {
    const trimmed = alert.trim();
    if (!trimmed) return;
    const hint = classifyAlert(trimmed);
    feed.push({
      title: t.alertTitle,
      message: trimmed,
      category: hint.category,
      tone: hint.tone,
      href: hint.href,
      dedupeKey: `alert-${slug(trimmed)}`,
    });
  });

  // 4. Biggest market move.
  const mover = biggestMover(summary.marketPrices);
  if (mover && Math.abs(mover.changePct) >= 1) {
    const pct = Math.abs(mover.changePct).toFixed(1);
    const rising = mover.changePct > 0;
    feed.push({
      title: rising ? t.marketUpTitle(mover.crop) : t.marketDownTitle(mover.crop),
      message: rising
        ? t.marketUpBody(mover.crop, pct, mover.price, mover.unit)
        : t.marketDownBody(mover.crop, pct, mover.price, mover.unit),
      category: "market",
      tone: rising ? "green" : "rose",
      href: "/market-prices",
      dedupeKey: `market-${slug(mover.crop)}`,
    });
  }

  // 5. Nearest task, as a gentle nudge.
  const task = summary.tasks[0];
  if (task) {
    feed.push({
      title: `${t.taskTitle} · ${task.due}`,
      message: `${task.title} — ${task.detail}`,
      category: "system",
      tone: task.tone,
      href: "/crop-calendar",
      dedupeKey: `task-${slug(task.title)}`,
    });
  }

  return feed.slice(0, limit);
}
