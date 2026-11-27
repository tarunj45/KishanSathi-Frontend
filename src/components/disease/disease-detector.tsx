"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import {
  AlertTriangle,
  Camera,
  CheckCircle2,
  Leaf,
  Loader2,
  ScanSearch,
  Search,
  ShieldCheck,
  Sprout,
  Stethoscope,
  Upload,
  UserRound,
  X,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { apiDetectDisease, type DiseasePrediction } from "@/lib/auth-client";
import { getToken } from "@/lib/use-auth";
import { cn } from "@/lib/utils";

const ANALYZE_STEPS = [
  "Reading the image",
  "Identifying the crop",
  "Checking leaf spots & patterns",
  "Matching likely disease",
  "Preparing treatment plan",
];

function severityTone(severity?: string | null) {
  const s = (severity ?? "").toLowerCase();
  if (s === "severe" || s === "high")
    return "border-rose-200 bg-rose-50 text-rose-700";
  if (s === "moderate") return "border-amber-200 bg-amber-50 text-amber-700";
  if (s === "mild" || s === "low")
    return "border-yellow-200 bg-yellow-50 text-yellow-700";
  return "border-emerald-200 bg-emerald-50 text-emerald-700";
}

/** A titled, full-width section block used across the report. */
function Section({
  icon,
  title,
  children,
}: {
  icon: React.ReactNode;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <Card className="p-5">
      <div className="flex items-center gap-2">
        <span className="text-emerald-600">{icon}</span>
        <h3 className="text-base font-semibold text-slate-900">{title}</h3>
      </div>
      <div className="mt-3">{children}</div>
    </Card>
  );
}

function Bullets({
  items,
  tone = "slate",
}: {
  items?: string[];
  tone?: "slate" | "emerald" | "rose";
}) {
  if (!items || items.length === 0) return null;
  const toneClass =
    tone === "emerald"
      ? "border-emerald-100 bg-emerald-50/60 text-emerald-900"
      : tone === "rose"
        ? "border-rose-100 bg-rose-50 text-rose-800"
        : "border-slate-200 bg-white text-slate-700";
  return (
    <ul className="grid gap-2 sm:grid-cols-2">
      {items.map((it) => (
        <li key={it} className={cn("rounded-xl border p-3 text-sm", toneClass)}>
          {it}
        </li>
      ))}
    </ul>
  );
}

interface DiseaseDetectorProps {
  /** Called after every successful diagnosis (e.g. to refresh scan history). */
  onDetected?: (prediction: DiseasePrediction) => void;
}

export function DiseaseDetector({ onDetected }: DiseaseDetectorProps = {}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const cameraRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [stepIndex, setStepIndex] = useState(0);
  const [result, setResult] = useState<DiseasePrediction | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!loading) {
      setStepIndex(0);
      return;
    }
    const id = setInterval(() => {
      setStepIndex((i) => Math.min(i + 1, ANALYZE_STEPS.length - 1));
    }, 900);
    return () => clearInterval(id);
  }, [loading]);

  const pickFile = (next: File | null) => {
    setResult(null);
    setError(null);
    if (preview) URL.revokeObjectURL(preview);
    if (!next) {
      setFile(null);
      setPreview(null);
      return;
    }
    setFile(next);
    setPreview(URL.createObjectURL(next));
  };

  const analyze = async () => {
    if (!file) return;
    const token = getToken();
    if (!token) {
      setError("Please sign in to analyze an image.");
      return;
    }
    setLoading(true);
    setError(null);
    setResult(null);
    try {
      const prediction = await apiDetectDisease(token, file);
      setResult(prediction);
      onDetected?.(prediction);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not analyze the image.",
      );
    } finally {
      setLoading(false);
    }
  };

  const confidencePct = result ? Math.round(result.confidence * 100) : 0;
  const engineLabel =
    result?.source === "gemini" ? "Gemini Vision AI" : "Local AI model";

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-5">
      {/* ---- Compact upload bar (single column) -------------------------- */}
      <Card className="p-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          {/* thumbnail / small dropzone */}
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            className="flex h-20 w-full shrink-0 items-center justify-center overflow-hidden rounded-xl border-2 border-dashed border-emerald-200 bg-emerald-50/60 transition hover:bg-emerald-50 sm:w-28"
          >
            {preview ? (
              <Image
                src={preview}
                alt="Selected crop"
                width={112}
                height={80}
                className="h-20 w-full object-cover"
                unoptimized
              />
            ) : (
              <Upload className="h-6 w-6 text-emerald-600" />
            )}
          </button>

          {/* text + actions */}
          <div className="flex min-w-0 flex-1 flex-col gap-2">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-emerald-700">
                Crop disease detection
              </p>
              <p className="text-sm text-slate-600">
                Upload a clear photo of one affected leaf — daylight, plain
                background, sharp focus.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button onClick={analyze} disabled={!file || loading}>
                {loading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" /> Analyzing
                  </>
                ) : (
                  <>
                    <ScanSearch className="h-4 w-4" /> Analyze
                  </>
                )}
              </Button>
              <Button
                variant="secondary"
                onClick={() => inputRef.current?.click()}
              >
                <Upload className="h-4 w-4" /> Upload
              </Button>
              <Button
                variant="secondary"
                onClick={() => cameraRef.current?.click()}
              >
                <Camera className="h-4 w-4" /> Camera
              </Button>
              {file ? (
                <Button
                  variant="ghost"
                  onClick={() => pickFile(null)}
                  disabled={loading}
                >
                  <X className="h-4 w-4" /> Clear
                </Button>
              ) : null}
            </div>
          </div>
        </div>

        <input
          ref={inputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          className="hidden"
          onChange={(e) => pickFile(e.target.files?.[0] ?? null)}
        />
        <input
          ref={cameraRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          capture="environment"
          className="hidden"
          onChange={(e) => pickFile(e.target.files?.[0] ?? null)}
        />

        {error ? (
          <p className="mt-3 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">
            {error}
          </p>
        ) : null}
      </Card>

      {/* ---- Highlighted analyzing / search state ------------------------ */}
      {loading ? (
        <Card className="overflow-hidden border-emerald-200 p-0">
          <div className="flex items-center gap-2 bg-emerald-600 px-5 py-3 text-white">
            <Search className="h-5 w-5 animate-pulse" />
            <p className="text-sm font-semibold">
              Analyzing your crop photo…
            </p>
          </div>
          <div className="space-y-2 p-5">
            {ANALYZE_STEPS.map((step, i) => {
              const done = i < stepIndex;
              const active = i === stepIndex;
              return (
                <div
                  key={step}
                  className={cn(
                    "flex items-center gap-3 rounded-xl border px-4 py-2.5 text-sm transition",
                    done
                      ? "border-emerald-100 bg-emerald-50/70 text-emerald-800"
                      : active
                        ? "border-emerald-300 bg-emerald-50 text-slate-900 shadow-sm ring-1 ring-emerald-200"
                        : "border-slate-100 bg-slate-50 text-slate-400",
                  )}
                >
                  {done ? (
                    <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                  ) : active ? (
                    <Loader2 className="h-4 w-4 animate-spin text-emerald-600" />
                  ) : (
                    <span className="h-4 w-4 rounded-full border border-slate-300" />
                  )}
                  {step}
                </div>
              );
            })}
          </div>
        </Card>
      ) : null}

      {/* ---- Full report, single column stacked -------------------------- */}
      {result && !loading ? (
        <div className="flex flex-col gap-4">
          {result.more_info_needed ? (
            <Card className="border-amber-200 bg-amber-50 p-5">
              <div className="flex items-center gap-2 text-amber-800">
                <AlertTriangle className="h-5 w-5" />
                <p className="text-sm font-semibold">
                  Need a better photo to be sure
                </p>
              </div>
              <p className="mt-2 text-sm text-amber-800">
                {result.more_info_needed}
              </p>
            </Card>
          ) : null}

          {/* header strip */}
          <Card className="p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-2xl font-semibold text-slate-900">
                  {result.crop} · {result.name}
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  Analyzed by {engineLabel}
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Badge
                  className={cn(
                    result.healthy
                      ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                      : "border-amber-200 bg-amber-50 text-amber-700",
                  )}
                >
                  {result.healthy ? "Healthy" : "Needs attention"}
                </Badge>
                {result.severity ? (
                  <Badge className={severityTone(result.severity)}>
                    Severity: {result.severity}
                  </Badge>
                ) : null}
                <Badge className="border-slate-200 bg-white text-slate-600">
                  Confidence (image estimate): {confidencePct}%
                </Badge>
              </div>
            </div>
          </Card>

          {/* Crop */}
          <Section icon={<Sprout className="h-4 w-4" />} title="🌱 Crop">
            <dl className="flex flex-wrap gap-x-8 gap-y-1.5 text-sm text-slate-700">
              <div className="flex gap-2">
                <dt className="font-medium text-slate-900">Common name:</dt>
                <dd>{result.crop}</dd>
              </div>
              {result.crop_scientific ? (
                <div className="flex gap-2">
                  <dt className="font-medium text-slate-900">Scientific:</dt>
                  <dd className="italic">{result.crop_scientific}</dd>
                </div>
              ) : null}
              {result.growth_stage ? (
                <div className="flex gap-2">
                  <dt className="font-medium text-slate-900">Growth stage:</dt>
                  <dd>{result.growth_stage}</dd>
                </div>
              ) : null}
            </dl>
          </Section>

          {/* Problem */}
          <Section
            icon={<Stethoscope className="h-4 w-4" />}
            title="🦠 Problem / Disease"
          >
            <dl className="flex flex-wrap gap-x-8 gap-y-1.5 text-sm text-slate-700">
              <div className="flex gap-2">
                <dt className="font-medium text-slate-900">Name:</dt>
                <dd>{result.name}</dd>
              </div>
              {result.local_name ? (
                <div className="flex gap-2">
                  <dt className="font-medium text-slate-900">Local name:</dt>
                  <dd>{result.local_name}</dd>
                </div>
              ) : null}
              {result.cause ? (
                <div className="flex gap-2">
                  <dt className="font-medium text-slate-900">Pathogen:</dt>
                  <dd>{result.cause}</dd>
                </div>
              ) : null}
            </dl>
            {result.why ? (
              <p className="mt-3 rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm text-slate-700">
                <span className="font-medium text-slate-900">Why: </span>
                {result.why}
              </p>
            ) : null}
          </Section>

          {/* Recognise */}
          {result.recognise && result.recognise.length > 0 ? (
            <Section
              icon={<Search className="h-4 w-4" />}
              title="🔍 How to Recognise It"
            >
              <Bullets items={result.recognise} />
            </Section>
          ) : null}

          {/* Do now */}
          {result.do_now && result.do_now.length > 0 ? (
            <Section
              icon={<AlertTriangle className="h-4 w-4" />}
              title="🚨 What To Do NOW"
            >
              <ol className="space-y-2">
                {result.do_now.map((step, i) => (
                  <li
                    key={step}
                    className="flex gap-3 rounded-xl border border-slate-200 bg-white p-3 text-sm text-slate-700"
                  >
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-xs font-semibold text-emerald-700">
                      {i + 1}
                    </span>
                    {step}
                  </li>
                ))}
              </ol>
            </Section>
          ) : null}

          {/* Treatment */}
          <Section icon={<Stethoscope className="h-4 w-4" />} title="💊 Treatment">
            {result.treatment_chemical &&
            result.treatment_chemical.length > 0 ? (
              <>
                <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Chemical control
                </p>
                <Bullets items={result.treatment_chemical} />
              </>
            ) : null}
            {result.treatment_cultural &&
            result.treatment_cultural.length > 0 ? (
              <>
                <p className="mb-2 mt-4 text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Farm practices
                </p>
                <Bullets items={result.treatment_cultural} tone="emerald" />
              </>
            ) : null}
            {result.treatment_avoid && result.treatment_avoid.length > 0 ? (
              <>
                <p className="mb-2 mt-4 text-xs font-semibold uppercase tracking-wide text-slate-500">
                  What NOT to do
                </p>
                <Bullets items={result.treatment_avoid} tone="rose" />
              </>
            ) : null}
            {(!result.treatment_chemical ||
              result.treatment_chemical.length === 0) &&
            (!result.treatment_cultural ||
              result.treatment_cultural.length === 0) &&
            result.treatment.length > 0 ? (
              <Bullets items={result.treatment} />
            ) : null}
          </Section>

          {/* Prevention */}
          {result.prevention && result.prevention.length > 0 ? (
            <Section
              icon={<ShieldCheck className="h-4 w-4" />}
              title="🌾 Prevention"
            >
              <Bullets items={result.prevention} tone="emerald" />
            </Section>
          ) : null}

          {/* Warning */}
          {(result.safety_precautions &&
            result.safety_precautions.length > 0) ||
          result.contact_expert ||
          result.needs_confirmation ? (
            <Section
              icon={<AlertTriangle className="h-4 w-4" />}
              title="⚠️ Important Warning"
            >
              {result.needs_confirmation ? (
                <p className="mb-2 text-sm text-slate-700">
                  This is an image-based estimate and should be confirmed by a
                  local expert before spraying.
                </p>
              ) : null}
              <Bullets items={result.safety_precautions} tone="rose" />
              {result.contact_expert ? (
                <p className="mt-3 rounded-xl border border-amber-100 bg-amber-50 p-3 text-sm text-amber-800">
                  {result.contact_expert}
                </p>
              ) : null}
            </Section>
          ) : null}

          {/* Farmer summary */}
          {result.farmer_summary ? (
            <Section
              icon={<UserRound className="h-4 w-4" />}
              title="👨‍🌾 Remember This"
            >
              <p className="rounded-xl border border-emerald-100 bg-emerald-50/60 p-3 text-sm leading-6 text-emerald-900">
                {result.farmer_summary}
              </p>
            </Section>
          ) : null}

          <p className="rounded-2xl border border-slate-200 bg-slate-50 p-3 text-xs leading-5 text-slate-500">
            This is an AI-assisted estimate, not a substitute for a local
            agronomist or KVK lab diagnosis. Always follow the product label.
          </p>
        </div>
      ) : null}

      {/* ---- Empty state ------------------------------------------------- */}
      {!result && !loading ? (
        <Card className="flex flex-col items-center justify-center p-10 text-center text-sm text-slate-500">
          <Leaf className="mb-3 h-8 w-8 text-slate-300" />
          Upload a leaf photo and tap Analyze to see the full diagnosis here.
        </Card>
      ) : null}
    </div>
  );
}
