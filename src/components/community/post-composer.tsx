"use client";

import { type FormEvent, useEffect, useRef, useState } from "react";
import { Camera, Loader2, Send, X } from "lucide-react";

import { buttonStyles } from "@/components/ui/button";
import {
  categoryLabels,
  type CommunityStrings,
} from "@/components/community/community-strings";
import { compressPhoto } from "@/components/community/image-compress";
import {
  apiCreatePost,
  FORUM_CATEGORIES,
  type ForumCategory,
  type ForumPostDetail,
} from "@/lib/community-client";
import { getToken } from "@/lib/use-auth";
import type { Lang } from "@/lib/use-language";
import { cn } from "@/lib/utils";

const TITLE_MAX = 160;
const BODY_MAX = 4000;

interface PostComposerProps {
  lang: Lang;
  t: CommunityStrings;
  defaultCrop?: string | null;
  onClose: () => void;
  onCreated: (post: ForumPostDetail) => void;
}

const inputClass =
  "mt-1 w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-400 focus:outline-none focus:ring-2 focus:ring-emerald-100";

/**
 * "Ask a question" sheet: title, details, topic, crop and an optional photo
 * that is compressed in the browser before upload. Full-screen on phones,
 * centred dialog on larger screens.
 */
export function PostComposer({ lang, t, defaultCrop, onClose, onCreated }: PostComposerProps) {
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [category, setCategory] = useState<ForumCategory>("crop");
  const [crop, setCrop] = useState(defaultCrop ?? "");
  const [photo, setPhoto] = useState<{ image: string; thumb: string } | null>(null);
  const [compressing, setCompressing] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [touched, setTouched] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const titleRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    titleRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = previous;
    };
  }, [onClose]);

  const titleError = title.trim().length < 6 ? t.titleTooShort : null;
  const bodyError = body.trim().length < 10 ? t.bodyTooShort : null;

  const pickPhoto = async (file: File | undefined) => {
    if (!file) return;
    setError(null);
    setCompressing(true);
    try {
      const out = await compressPhoto(file);
      setPhoto({ image: out.image, thumb: out.thumb });
    } catch (err) {
      setError(err instanceof Error && err.message === "too-large" ? t.photoTooBig : t.photoError);
    } finally {
      setCompressing(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setTouched(true);
    if (titleError || bodyError) return;
    const token = getToken();
    if (!token) {
      setError(t.signedOut);
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      const created = await apiCreatePost(token, {
        title: title.trim(),
        body: body.trim(),
        category,
        crop: crop.trim() || null,
        language: lang,
        imageData: photo?.image ?? null,
        imageThumb: photo?.thumb ?? null,
      });
      onCreated(created);
    } catch (err) {
      setError(err instanceof Error && err.message ? err.message : t.actionError);
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[70] flex items-end justify-center bg-slate-900/40 backdrop-blur-sm sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="ks-composer-title"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <form
        onSubmit={submit}
        className="flex max-h-[100dvh] w-full flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl sm:max-h-[90vh] sm:max-w-2xl sm:rounded-3xl"
      >
        <div className="flex items-start justify-between gap-3 border-b border-slate-100 px-5 py-4 sm:px-6">
          <div>
            <h2 id="ks-composer-title" className="text-lg font-bold text-slate-900">
              {t.composerTitle}
            </h2>
            <p className="mt-0.5 text-sm text-slate-500">{t.composerHint}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.close}
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-5 w-5" aria-hidden />
          </button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto px-5 py-5 sm:px-6">
          <label className="block text-sm font-semibold text-slate-700">
            <span className="flex items-center justify-between">
              {t.fieldTitle}
              <span className="text-xs font-normal text-slate-400">
                {t.chars(title.length, TITLE_MAX)}
              </span>
            </span>
            <input
              ref={titleRef}
              value={title}
              maxLength={TITLE_MAX}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={t.fieldTitlePlaceholder}
              className={inputClass}
              aria-invalid={touched && Boolean(titleError)}
            />
            {touched && titleError ? (
              <span className="mt-1 block text-xs font-medium text-rose-600">{titleError}</span>
            ) : null}
          </label>

          <label className="block text-sm font-semibold text-slate-700">
            <span className="flex items-center justify-between">
              {t.fieldBody}
              <span className="text-xs font-normal text-slate-400">
                {t.chars(body.length, BODY_MAX)}
              </span>
            </span>
            <textarea
              value={body}
              maxLength={BODY_MAX}
              rows={5}
              onChange={(e) => setBody(e.target.value)}
              placeholder={t.fieldBodyPlaceholder}
              className={cn(inputClass, "resize-y leading-6")}
              aria-invalid={touched && Boolean(bodyError)}
            />
            {touched && bodyError ? (
              <span className="mt-1 block text-xs font-medium text-rose-600">{bodyError}</span>
            ) : null}
          </label>

          <fieldset>
            <legend className="text-sm font-semibold text-slate-700">{t.fieldCategory}</legend>
            <div className="mt-2 flex flex-wrap gap-2">
              {FORUM_CATEGORIES.map((key) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setCategory(key)}
                  aria-pressed={category === key}
                  className={cn(
                    "rounded-full border px-3 py-1.5 text-xs font-semibold transition",
                    category === key
                      ? "border-emerald-600 bg-emerald-600 text-white"
                      : "border-slate-200 bg-white text-slate-600 hover:border-emerald-200",
                  )}
                >
                  {categoryLabels[lang][key]}
                </button>
              ))}
            </div>
          </fieldset>

          <label className="block text-sm font-semibold text-slate-700">
            {t.fieldCrop}
            <input
              value={crop}
              maxLength={60}
              onChange={(e) => setCrop(e.target.value)}
              placeholder={t.fieldCropPlaceholder}
              className={inputClass}
            />
          </label>

          <div>
            <p className="text-sm font-semibold text-slate-700">{t.fieldPhoto}</p>
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              capture="environment"
              className="sr-only"
              onChange={(e) => void pickPhoto(e.target.files?.[0])}
              aria-label={t.addPhoto}
            />
            <div className="mt-2 flex flex-wrap items-center gap-3">
              {photo ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={photo.thumb}
                  alt={t.photo}
                  className="h-20 w-20 rounded-2xl border border-slate-200 object-cover"
                />
              ) : null}
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                disabled={compressing}
                className={buttonStyles("secondary", "px-4 py-2 text-xs")}
              >
                {compressing ? (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
                ) : (
                  <Camera className="h-4 w-4" aria-hidden />
                )}
                {compressing ? t.compressing : photo ? t.changePhoto : t.addPhoto}
              </button>
              {photo ? (
                <button
                  type="button"
                  onClick={() => setPhoto(null)}
                  className={buttonStyles("ghost", "px-3 py-2 text-xs text-rose-600 hover:bg-rose-50")}
                >
                  {t.removePhoto}
                </button>
              ) : null}
            </div>
          </div>

          {error ? (
            <p role="alert" className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
              {error}
            </p>
          ) : null}
        </div>

        <div className="flex flex-col-reverse gap-2 border-t border-slate-100 px-5 py-4 sm:flex-row sm:justify-end sm:px-6">
          <button type="button" onClick={onClose} className={buttonStyles("ghost")}>
            {t.cancel}
          </button>
          <button
            type="submit"
            disabled={submitting || compressing}
            className={buttonStyles("primary")}
          >
            {submitting ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
            ) : (
              <Send className="h-4 w-4" aria-hidden />
            )}
            {submitting ? t.posting : t.post}
          </button>
        </div>
      </form>
    </div>
  );
}
