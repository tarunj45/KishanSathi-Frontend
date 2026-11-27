"use client";

import { Clock, Eye, MapPin } from "lucide-react";

import type { FairPriceHint, ListingCard as Listing } from "@/lib/marketplace-client";
import type { Lang } from "@/lib/use-language";
import { cn } from "@/lib/utils";

import {
  categoryColor,
  categoryIcon,
  categoryLabel,
  placeLabel,
  priceUnitLabel,
  rupees,
  timeAgo,
  unitLabel,
  type MarketStrings,
} from "./meta";

const FAIR_STYLES: Record<FairPriceHint["verdict"], string> = {
  low: "border-sky-200 bg-sky-50 text-sky-800",
  fair: "border-emerald-200 bg-emerald-50 text-emerald-800",
  high: "border-amber-200 bg-amber-50 text-amber-800",
};

export function FairPriceBadge({
  hint,
  t,
  className,
}: {
  hint: FairPriceHint;
  t: MarketStrings;
  className?: string;
}) {
  const label =
    hint.verdict === "low" ? t.fairLow : hint.verdict === "high" ? t.fairHigh : t.fairFair;
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-semibold",
        FAIR_STYLES[hint.verdict],
        className,
      )}
      title={t.fairDetail
        .replace("{c}", hint.crop)
        .replace("{r}", Math.round(hint.referencePricePerQtl).toLocaleString("en-IN"))
        .replace("{a}", Math.round(hint.askedPricePerQtl).toLocaleString("en-IN"))
        .replace("{d}", `${hint.diffPct > 0 ? "+" : ""}${hint.diffPct}`)}
    >
      {label}
    </span>
  );
}

export function StatusPill({ listing, t }: { listing: Listing; t: MarketStrings }) {
  if (listing.status === "sold") {
    return <Pill className="bg-slate-900 text-white">{t.sold}</Pill>;
  }
  if (listing.status === "closed") {
    return <Pill className="bg-slate-200 text-slate-700">{t.closed}</Pill>;
  }
  if (listing.isExpired) {
    return <Pill className="bg-rose-100 text-rose-700">{t.expired}</Pill>;
  }
  return null;
}

function Pill({ children, className }: { children: React.ReactNode; className: string }) {
  return (
    <span className={cn("rounded-full px-2.5 py-0.5 text-[11px] font-bold", className)}>
      {children}
    </span>
  );
}

/** One responsive card in the browse / my-listings grid. */
export function ListingCard({
  listing,
  lang,
  t,
  onOpen,
}: {
  listing: Listing;
  lang: Lang;
  t: MarketStrings;
  onOpen: (id: string) => void;
}) {
  const Icon = categoryIcon(listing.category);
  const color = categoryColor(listing.category);
  const place = placeLabel([listing.village, listing.district]);
  const inactive = listing.status !== "active" || listing.isExpired;

  return (
    <button
      type="button"
      onClick={() => onOpen(listing.id)}
      className={cn(
        "group flex h-full flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white text-left shadow-[0_10px_30px_rgba(15,23,42,0.05)] transition hover:-translate-y-0.5 hover:border-emerald-300 hover:shadow-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500",
        inactive && "opacity-75",
      )}
    >
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-slate-50">
        {listing.thumbData ? (
          // Data-URL thumbnails: next/image adds nothing here.
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={listing.thumbData}
            alt={listing.title}
            className="h-full w-full object-cover transition group-hover:scale-105"
            loading="lazy"
          />
        ) : (
          <div
            className="flex h-full w-full items-center justify-center"
            style={{ backgroundColor: `${color}14` }}
          >
            <Icon className="h-14 w-14" style={{ color }} />
          </div>
        )}
        <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
          <span className="rounded-full bg-white/95 px-2.5 py-0.5 text-[11px] font-semibold text-slate-700 shadow-sm">
            {categoryLabel(listing.category, lang)}
          </span>
          {listing.isMine ? (
            <span className="rounded-full bg-emerald-600 px-2.5 py-0.5 text-[11px] font-semibold text-white shadow-sm">
              {t.yours}
            </span>
          ) : null}
        </div>
        <div className="absolute right-3 top-3">
          <StatusPill listing={listing} t={t} />
        </div>
      </div>

      <div className="flex flex-1 flex-col gap-2 p-4">
        <h3 className="line-clamp-2 font-semibold leading-snug text-slate-900">
          {listing.title}
        </h3>
        <div className="flex flex-wrap items-baseline gap-x-1.5">
          <span className="text-xl font-bold text-emerald-700">{rupees(listing.price)}</span>
          <span className="text-xs text-slate-500">
            {priceUnitLabel(listing.priceUnit, lang)}
          </span>
          {listing.negotiable ? (
            <span className="text-[11px] font-medium text-slate-400">· {t.negotiable}</span>
          ) : null}
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          {listing.quantity != null ? (
            <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">
              {listing.quantity.toLocaleString("en-IN")} {unitLabel(listing.unit, lang)}
            </span>
          ) : null}
          {listing.fairPrice ? <FairPriceBadge hint={listing.fairPrice} t={t} /> : null}
        </div>
        <div className="mt-auto space-y-1 pt-2 text-xs text-slate-500">
          {place || listing.distanceKm != null ? (
            <p className="flex items-center gap-1.5 truncate">
              <MapPin className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">
                {place}
                {listing.distanceKm != null && !listing.isMine
                  ? `${place ? " · " : ""}${listing.distanceKm} ${t.kmAway}`
                  : ""}
              </span>
            </p>
          ) : null}
          <p className="flex items-center justify-between gap-2">
            <span className="flex items-center gap-1.5">
              <Clock className="h-3.5 w-3.5" />
              {timeAgo(listing.createdAt, lang)}
            </span>
            <span className="flex items-center gap-1">
              <Eye className="h-3.5 w-3.5" />
              {listing.views}
            </span>
          </p>
        </div>
      </div>
    </button>
  );
}
