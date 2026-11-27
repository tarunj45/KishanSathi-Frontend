"use client";

import { useEffect } from "react";
import {
  CheckCircle2,
  Clock,
  Eye,
  Loader2,
  MapPin,
  MessageCircle,
  Pencil,
  Phone,
  RotateCcw,
  Trash2,
  User,
  X,
  XCircle,
} from "lucide-react";

import type { ListingDetail, ListingStatus } from "@/lib/marketplace-client";
import type { Lang } from "@/lib/use-language";
import { cn } from "@/lib/utils";

import { FairPriceBadge, StatusPill } from "./listing-card";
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

interface Props {
  listing: ListingDetail | null;
  loading: boolean;
  error: string | null;
  busy: boolean;
  lang: Lang;
  t: MarketStrings;
  onClose: () => void;
  onEdit: (l: ListingDetail) => void;
  onStatus: (l: ListingDetail, status: ListingStatus) => void;
  onDelete: (l: ListingDetail) => void;
}

/** Full listing view with Call / WhatsApp for buyers and owner actions. */
export function ListingDetailModal({
  listing,
  loading,
  error,
  busy,
  lang,
  t,
  onClose,
  onEdit,
  onStatus,
  onDelete,
}: Props) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const Icon = listing ? categoryIcon(listing.category) : null;
  const color = listing ? categoryColor(listing.category) : "#64748b";
  const waText = listing ? t.whatsappText.replace("{t}", listing.title) : "";
  const isLive = listing ? listing.status === "active" && !listing.isExpired : false;

  return (
    <div
      className="fixed inset-0 z-[2000] flex items-end justify-center bg-slate-900/50 p-0 sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={listing?.title ?? t.title}
      onClick={onClose}
    >
      <div
        className="relative max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-t-3xl bg-white shadow-2xl sm:rounded-3xl"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label={t.closeModal}
          className="absolute right-3 top-3 z-10 inline-flex h-9 w-9 items-center justify-center rounded-full bg-white/90 text-slate-600 shadow hover:bg-white"
        >
          <X className="h-5 w-5" />
        </button>

        {loading ? (
          <div className="flex min-h-[300px] items-center justify-center">
            <Loader2 className="h-8 w-8 animate-spin text-emerald-600" />
          </div>
        ) : error || !listing ? (
          <div className="p-8 text-center text-sm font-medium text-rose-700">
            {error ?? t.loadError}
          </div>
        ) : (
          <>
            <div className="relative aspect-[16/10] w-full bg-slate-50">
              {listing.imageData ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={listing.imageData}
                  alt={listing.title}
                  className="h-full w-full object-contain"
                />
              ) : Icon ? (
                <div
                  className="flex h-full w-full items-center justify-center"
                  style={{ backgroundColor: `${color}14` }}
                >
                  <Icon className="h-20 w-20" style={{ color }} />
                </div>
              ) : null}
              <div className="absolute left-4 top-4 flex gap-1.5">
                <span className="rounded-full bg-white/95 px-3 py-1 text-xs font-semibold text-slate-700 shadow-sm">
                  {categoryLabel(listing.category, lang)}
                </span>
                <StatusPill listing={listing} t={t} />
              </div>
            </div>

            <div className="space-y-5 p-5 sm:p-6">
              <div>
                <h2 className="text-xl font-bold text-slate-900 sm:text-2xl">{listing.title}</h2>
                <p className="mt-0.5 text-sm text-slate-500">{listing.itemName}</p>
              </div>

              <div className="flex flex-wrap items-end gap-x-3 gap-y-2">
                <div className="flex items-baseline gap-1.5">
                  <span className="text-3xl font-bold text-emerald-700">
                    {rupees(listing.price)}
                  </span>
                  <span className="text-sm text-slate-500">
                    {priceUnitLabel(listing.priceUnit, lang)}
                  </span>
                </div>
                <span className="text-sm font-medium text-slate-500">
                  {listing.negotiable ? t.negotiable : t.fixedPrice}
                </span>
              </div>

              {listing.fairPrice ? (
                <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3 text-sm">
                  <FairPriceBadge hint={listing.fairPrice} t={t} />
                  <p className="mt-1.5 text-slate-600">
                    {t.fairDetail
                      .replace("{c}", listing.fairPrice.crop)
                      .replace(
                        "{r}",
                        Math.round(listing.fairPrice.referencePricePerQtl).toLocaleString("en-IN"),
                      )
                      .replace(
                        "{a}",
                        Math.round(listing.fairPrice.askedPricePerQtl).toLocaleString("en-IN"),
                      )
                      .replace(
                        "{d}",
                        `${listing.fairPrice.diffPct > 0 ? "+" : ""}${listing.fairPrice.diffPct}`,
                      )}
                  </p>
                  <p className="mt-0.5 text-xs text-slate-400">
                    {listing.fairPrice.source === "mandi_history"
                      ? t.fairSourceLive
                      : t.fairSourceRef}
                  </p>
                </div>
              ) : null}

              <dl className="grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
                {listing.quantity != null ? (
                  <Info label={t.quantity}>
                    {listing.quantity.toLocaleString("en-IN")} {unitLabel(listing.unit, lang)}
                  </Info>
                ) : null}
                <Info label={listing.listingType === "buy_request" ? t.buyer : t.seller}>
                  <span className="inline-flex items-center gap-1.5">
                    <User className="h-4 w-4 text-slate-400" />
                    {listing.sellerName}
                  </span>
                </Info>
                <Info label={t.location}>
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin className="h-4 w-4 text-slate-400" />
                    {placeLabel([listing.village, listing.district, listing.state]) || "—"}
                    {listing.distanceKm != null && !listing.isMine
                      ? ` · ${listing.distanceKm} ${t.kmAway}`
                      : ""}
                  </span>
                </Info>
                <Info label={t.posted}>
                  <span className="inline-flex items-center gap-1.5">
                    <Clock className="h-4 w-4 text-slate-400" />
                    {timeAgo(listing.createdAt, lang)} ·{" "}
                    <Eye className="h-4 w-4 text-slate-400" /> {listing.views} {t.views}
                  </span>
                </Info>
                <Info label={listing.isExpired ? t.expired : t.expires}>
                  {new Date(listing.expiresAt).toLocaleDateString(
                    lang === "hi" ? "hi-IN" : "en-IN",
                    { day: "numeric", month: "short", year: "numeric" },
                  )}
                </Info>
              </dl>

              {listing.description ? (
                <div>
                  <h3 className="text-sm font-semibold text-slate-900">{t.description}</h3>
                  <p className="mt-1 whitespace-pre-line text-sm text-slate-600">
                    {listing.description}
                  </p>
                </div>
              ) : null}

              {listing.isMine ? (
                <div className="flex flex-wrap gap-2 border-t border-slate-100 pt-4">
                  <ActionBtn onClick={() => onEdit(listing)} disabled={busy} icon={<Pencil className="h-4 w-4" />}>
                    {t.edit}
                  </ActionBtn>
                  {isLive ? (
                    <>
                      <ActionBtn
                        onClick={() => onStatus(listing, "sold")}
                        disabled={busy}
                        icon={<CheckCircle2 className="h-4 w-4" />}
                        tone="primary"
                      >
                        {t.markSold}
                      </ActionBtn>
                      <ActionBtn
                        onClick={() => onStatus(listing, "closed")}
                        disabled={busy}
                        icon={<XCircle className="h-4 w-4" />}
                      >
                        {t.close}
                      </ActionBtn>
                    </>
                  ) : (
                    <ActionBtn
                      onClick={() => onStatus(listing, "active")}
                      disabled={busy}
                      icon={<RotateCcw className="h-4 w-4" />}
                      tone="primary"
                    >
                      {t.reopen}
                    </ActionBtn>
                  )}
                  <ActionBtn
                    onClick={() => onDelete(listing)}
                    disabled={busy}
                    icon={busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
                    tone="danger"
                  >
                    {t.delete}
                  </ActionBtn>
                </div>
              ) : isLive ? (
                <div className="grid grid-cols-2 gap-3 border-t border-slate-100 pt-4">
                  <a
                    href={`tel:+91${listing.contactPhone}`}
                    className="inline-flex items-center justify-center gap-2 rounded-2xl bg-emerald-600 px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700"
                  >
                    <Phone className="h-4 w-4" />
                    {t.call}
                  </a>
                  <a
                    href={`https://wa.me/91${listing.contactPhone}?text=${encodeURIComponent(waText)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center gap-2 rounded-2xl bg-[#25D366] px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:brightness-95"
                  >
                    <MessageCircle className="h-4 w-4" />
                    {t.whatsapp}
                  </a>
                </div>
              ) : null}
            </div>
          </>
        )}
      </div>
    </div>
  );
}

function Info({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="rounded-2xl border border-slate-100 bg-white p-3">
      <dt className="text-xs font-medium text-slate-500">{label}</dt>
      <dd className="mt-0.5 font-medium text-slate-900">{children}</dd>
    </div>
  );
}

function ActionBtn({
  onClick,
  disabled,
  icon,
  tone = "default",
  children,
}: {
  onClick: () => void;
  disabled?: boolean;
  icon: React.ReactNode;
  tone?: "default" | "primary" | "danger";
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={cn(
        "inline-flex items-center gap-1.5 rounded-2xl px-4 py-2.5 text-sm font-semibold transition disabled:opacity-60",
        tone === "primary" && "bg-emerald-600 text-white hover:bg-emerald-700",
        tone === "danger" && "border border-rose-200 bg-white text-rose-600 hover:bg-rose-50",
        tone === "default" && "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50",
      )}
    >
      {icon}
      {children}
    </button>
  );
}
