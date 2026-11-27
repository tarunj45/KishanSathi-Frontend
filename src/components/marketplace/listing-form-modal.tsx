"use client";

import { useEffect, useRef, useState } from "react";
import { ImagePlus, Loader2, MapPin, Trash2, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import type {
  ListingDetail,
  ListingInput,
  ListingType,
} from "@/lib/marketplace-client";
import type { Lang } from "@/lib/use-language";
import { cn } from "@/lib/utils";

import { compressPhoto } from "./image";
import {
  categoryIcon,
  categoryLabel,
  EQUIPMENT_CATEGORIES,
  PRICE_UNITS_BY_TYPE,
  priceUnitLabel,
  PRODUCE_CATEGORIES,
  UNIT_LABELS,
  type MarketStrings,
} from "./meta";

interface Props {
  initial: ListingDetail | null;
  defaultType: ListingType;
  saving: boolean;
  error: string | null;
  lang: Lang;
  t: MarketStrings;
  onClose: () => void;
  onSubmit: (input: ListingInput) => void;
}

const inputCls =
  "w-full rounded-2xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-900 outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100";

function categoriesFor(type: ListingType): string[] {
  if (type === "sell_produce") return [...PRODUCE_CATEGORIES, "other"];
  if (type === "rent_equipment") return [...EQUIPMENT_CATEGORIES, "other"];
  return [...PRODUCE_CATEGORIES, ...EQUIPMENT_CATEGORIES, "other"];
}

/** Create / edit listing form with client-side photo compression. */
export function ListingFormModal({
  initial,
  defaultType,
  saving,
  error,
  lang,
  t,
  onClose,
  onSubmit,
}: Props) {
  const [type, setType] = useState<ListingType>(initial?.listingType ?? defaultType);
  const [title, setTitle] = useState(initial?.title ?? "");
  const [category, setCategory] = useState(
    initial?.category ?? categoriesFor(initial?.listingType ?? defaultType)[0],
  );
  const [itemName, setItemName] = useState(initial?.itemName ?? "");
  const [quantity, setQuantity] = useState(
    initial?.quantity != null ? String(initial.quantity) : "",
  );
  const [unit, setUnit] = useState(initial?.unit ?? "");
  const [price, setPrice] = useState(initial ? String(initial.price) : "");
  const [priceUnit, setPriceUnit] = useState(
    initial?.priceUnit ?? PRICE_UNITS_BY_TYPE[initial?.listingType ?? defaultType][0],
  );
  const [negotiable, setNegotiable] = useState(initial?.negotiable ?? true);
  const [phone, setPhone] = useState(initial?.contactPhone ?? "");
  const [description, setDescription] = useState(initial?.description ?? "");
  const [days, setDays] = useState(30);

  const [newPhoto, setNewPhoto] = useState<{ imageData: string; thumbData: string } | null>(
    null,
  );
  const [removeImage, setRemoveImage] = useState(false);
  const [compressing, setCompressing] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const changeType = (next: ListingType) => {
    setType(next);
    const cats = categoriesFor(next);
    if (!cats.includes(category)) setCategory(cats[0]);
    const units = PRICE_UNITS_BY_TYPE[next];
    if (!units.includes(priceUnit)) setPriceUnit(units[0]);
  };

  const pickPhoto = async (file: File | undefined) => {
    if (!file) return;
    setCompressing(true);
    setLocalError(null);
    try {
      const out = await compressPhoto(file);
      setNewPhoto({ imageData: out.imageData, thumbData: out.thumbData });
      setRemoveImage(false);
    } catch {
      setLocalError(t.photoError);
    } finally {
      setCompressing(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  const preview = newPhoto?.imageData ?? (!removeImage ? initial?.imageData ?? null : null);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (title.trim().length < 3) return setLocalError(t.titleRequired);
    if (itemName.trim().length < 2) return setLocalError(t.itemRequired);
    const p = Number(price);
    if (!price || Number.isNaN(p) || p <= 0) return setLocalError(t.priceRequired);
    const q = quantity.trim() ? Number(quantity) : null;
    if (q != null && (Number.isNaN(q) || q <= 0)) return setLocalError(t.qtyUnitBoth);
    if (q != null && !unit) return setLocalError(t.qtyUnitBoth);
    const ph = phone.trim();
    if (ph && !/^[6-9]\d{9}$/.test(ph)) return setLocalError(t.phoneInvalid);
    setLocalError(null);
    onSubmit({
      listingType: type,
      title: title.trim(),
      category,
      itemName: itemName.trim(),
      quantity: q,
      unit: q != null ? unit : null,
      price: p,
      priceUnit,
      negotiable,
      contactPhone: ph || null,
      description: description.trim() || null,
      imageData: newPhoto?.imageData ?? null,
      thumbData: newPhoto?.thumbData ?? null,
      removeImage: !newPhoto && removeImage,
      expiresInDays: days,
    });
  };

  const titlePlaceholder =
    type === "sell_produce"
      ? t.titlePlaceholderSell
      : type === "rent_equipment"
        ? t.titlePlaceholderRent
        : t.titlePlaceholderBuy;

  const shownError = localError ?? error;

  return (
    <div
      className="fixed inset-0 z-[2000] flex items-end justify-center bg-slate-900/50 sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={initial ? t.formEdit : t.formNew}
      onClick={onClose}
    >
      <form
        onSubmit={submit}
        onClick={(e) => e.stopPropagation()}
        className="relative max-h-[94vh] w-full max-w-2xl overflow-y-auto rounded-t-3xl bg-white p-5 shadow-2xl sm:rounded-3xl sm:p-6"
      >
        <div className="flex items-start justify-between gap-3">
          <h2 className="text-xl font-bold text-slate-900">
            {initial ? t.formEdit : t.formNew}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.cancel}
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-5 space-y-5">
          {/* type */}
          <fieldset>
            <legend className="mb-2 text-sm font-medium text-slate-700">{t.type}</legend>
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  ["sell_produce", t.typeSell],
                  ["rent_equipment", t.typeRent],
                  ["buy_request", t.typeBuy],
                ] as const
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => changeType(key)}
                  aria-pressed={type === key}
                  className={cn(
                    "rounded-2xl border px-2 py-3 text-xs font-semibold transition sm:text-sm",
                    type === key
                      ? "border-emerald-500 bg-emerald-50 text-emerald-800 ring-2 ring-emerald-100"
                      : "border-slate-200 text-slate-600 hover:border-emerald-300",
                  )}
                >
                  {label}
                </button>
              ))}
            </div>
          </fieldset>

          {/* category */}
          <fieldset>
            <legend className="mb-2 text-sm font-medium text-slate-700">{t.category}</legend>
            <div className="flex flex-wrap gap-2">
              {categoriesFor(type).map((c) => {
                const Icon = categoryIcon(c);
                return (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setCategory(c)}
                    aria-pressed={category === c}
                    className={cn(
                      "inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition",
                      category === c
                        ? "border-emerald-500 bg-emerald-50 text-emerald-800"
                        : "border-slate-200 text-slate-600 hover:border-emerald-300",
                    )}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    {categoryLabel(c, lang)}
                  </button>
                );
              })}
            </div>
          </fieldset>

          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block space-y-1.5 sm:col-span-2">
              <span className="text-sm font-medium text-slate-700">{t.listingTitle}</span>
              <input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                maxLength={120}
                placeholder={titlePlaceholder}
                className={inputCls}
              />
            </label>
            <label className="block space-y-1.5 sm:col-span-2">
              <span className="text-sm font-medium text-slate-700">{t.itemName}</span>
              <input
                value={itemName}
                onChange={(e) => setItemName(e.target.value)}
                maxLength={80}
                placeholder={t.itemPlaceholder}
                className={inputCls}
              />
            </label>

            <label className="block space-y-1.5">
              <span className="text-sm font-medium text-slate-700">{t.qty}</span>
              <div className="flex gap-2">
                <input
                  inputMode="decimal"
                  value={quantity}
                  onChange={(e) => setQuantity(e.target.value.replace(/[^\d.]/g, ""))}
                  placeholder="40"
                  className={cn(inputCls, "min-w-0 flex-1")}
                />
                <select
                  value={unit}
                  onChange={(e) => setUnit(e.target.value)}
                  className={cn(inputCls, "w-32")}
                  aria-label={t.unit}
                >
                  <option value="">{t.unit}</option>
                  {Object.keys(UNIT_LABELS).map((u) => (
                    <option key={u} value={u}>
                      {UNIT_LABELS[u][lang]}
                    </option>
                  ))}
                </select>
              </div>
            </label>

            <label className="block space-y-1.5">
              <span className="text-sm font-medium text-slate-700">
                {type === "buy_request" ? t.budget : t.price}
              </span>
              <div className="flex gap-2">
                <input
                  inputMode="decimal"
                  value={price}
                  onChange={(e) => setPrice(e.target.value.replace(/[^\d.]/g, ""))}
                  placeholder="2400"
                  className={cn(inputCls, "min-w-0 flex-1")}
                />
                <select
                  value={priceUnit}
                  onChange={(e) => setPriceUnit(e.target.value)}
                  className={cn(inputCls, "w-32")}
                  aria-label={t.priceUnit}
                >
                  {PRICE_UNITS_BY_TYPE[type].map((u) => (
                    <option key={u} value={u}>
                      {priceUnitLabel(u, lang)}
                    </option>
                  ))}
                </select>
              </div>
            </label>

            <label className="flex items-center gap-2 text-sm text-slate-700 sm:col-span-2">
              <input
                type="checkbox"
                checked={negotiable}
                onChange={(e) => setNegotiable(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
              />
              {t.isNegotiable}
            </label>

            <label className="block space-y-1.5">
              <span className="text-sm font-medium text-slate-700">{t.phone}</span>
              <input
                inputMode="numeric"
                value={phone}
                onChange={(e) => setPhone(e.target.value.replace(/\D/g, "").slice(0, 10))}
                placeholder="98XXXXXXXX"
                className={inputCls}
              />
              <span className="block text-xs text-slate-400">{t.phoneHint}</span>
            </label>

            <label className="block space-y-1.5">
              <span className="text-sm font-medium text-slate-700">{t.duration}</span>
              <select
                value={days}
                onChange={(e) => setDays(Number(e.target.value))}
                className={inputCls}
              >
                {[7, 15, 30, 60, 90].map((d) => (
                  <option key={d} value={d}>
                    {d} {t.days}
                  </option>
                ))}
              </select>
            </label>

            <label className="block space-y-1.5 sm:col-span-2">
              <span className="text-sm font-medium text-slate-700">{t.details}</span>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                maxLength={2000}
                rows={3}
                placeholder={t.detailsPlaceholder}
                className={cn(inputCls, "resize-none")}
              />
            </label>
          </div>

          {/* photo */}
          <div>
            <p className="mb-2 text-sm font-medium text-slate-700">{t.photo}</p>
            <div className="flex flex-wrap items-center gap-3">
              {preview ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={preview}
                  alt=""
                  className="h-24 w-32 rounded-2xl border border-slate-200 object-cover"
                />
              ) : null}
              <input
                ref={fileRef}
                type="file"
                accept="image/*"
                capture="environment"
                className="hidden"
                onChange={(e) => void pickPhoto(e.target.files?.[0])}
              />
              <Button
                type="button"
                variant="secondary"
                onClick={() => fileRef.current?.click()}
                disabled={compressing}
              >
                {compressing ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <ImagePlus className="h-4 w-4" />
                )}
                {compressing ? t.compressing : preview ? t.changePhoto : t.addPhoto}
              </Button>
              {preview ? (
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => {
                    setNewPhoto(null);
                    setRemoveImage(true);
                  }}
                >
                  <Trash2 className="h-4 w-4" />
                  {t.removePhoto}
                </Button>
              ) : null}
            </div>
          </div>

          <p className="flex items-start gap-2 rounded-2xl bg-slate-50 px-3 py-2 text-xs text-slate-500">
            <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            {t.locationHint}
          </p>

          {shownError ? (
            <p className="rounded-2xl border border-rose-200 bg-rose-50 px-3 py-2 text-sm font-medium text-rose-700">
              {shownError}
            </p>
          ) : null}

          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button type="button" variant="ghost" onClick={onClose}>
              {t.cancel}
            </Button>
            <Button type="submit" disabled={saving || compressing}>
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              {saving ? t.saving : initial ? t.submitEdit : t.submitNew}
            </Button>
          </div>
        </div>
      </form>
    </div>
  );
}
