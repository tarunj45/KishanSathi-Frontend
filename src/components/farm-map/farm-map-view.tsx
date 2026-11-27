"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Bug,
  Check,
  Crosshair,
  Layers,
  Loader2,
  LocateFixed,
  Map as MapIcon,
  MapPin,
  Navigation,
  Pencil,
  PenLine,
  RefreshCw,
  Ruler,
  Store,
  Trash2,
  Undo2,
  X,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  apiCreateField,
  apiDeleteField,
  apiGetFarmMapOverview,
  apiGetNearbyMandis,
  apiGetPestHeatmap,
  apiListFields,
  apiUpdateField,
  type FarmField,
  type FarmMapOverview,
  type Mandi,
  type PestHeatmap,
} from "@/lib/farm-map-client";
import { getToken } from "@/lib/use-auth";
import { useLanguage } from "@/lib/use-language";
import { cn } from "@/lib/utils";

import { FieldForm, type FieldFormState } from "./field-form";
import {
  formatAcres,
  formatMetres,
  fromGeoPolygon,
  polygonAreaSqM,
  polygonPerimeterM,
  SQ_M_PER_ACRE,
  toGeoPolygon,
  type LatLng,
} from "./geo";
import type { MapFocus } from "./leaflet-map";
import {
  farmMapStrings,
  HEAT_COLORS,
  IRRIGATION_LABELS,
  labelOf,
  SOIL_LABELS,
} from "./strings";

const LeafletMap = dynamic(() => import("./leaflet-map"), {
  ssr: false,
  loading: () => (
    <div className="flex h-full w-full items-center justify-center bg-slate-100">
      <Loader2 className="h-8 w-8 animate-spin text-emerald-600" />
    </div>
  ),
});

type Mode = "view" | "draw" | "form";

const DEFAULT_COLORS = [
  "#16a34a",
  "#0ea5e9",
  "#f59e0b",
  "#8b5cf6",
  "#e11d48",
  "#14b8a6",
  "#a16207",
  "#475569",
];

const EMPTY_FORM: FieldFormState = {
  id: null,
  name: "",
  crop: "",
  soilType: "",
  irrigation: "",
  color: DEFAULT_COLORS[0],
  notes: "",
};

const HEAT_RADII = [10, 25, 50];
const MANDI_RADII = [50, 150, 300];

export function FarmMapView() {
  const { lang } = useLanguage();
  const t = farmMapStrings[lang];

  const [overview, setOverview] = useState<FarmMapOverview | null>(null);
  const [fields, setFields] = useState<FarmField[]>([]);
  const [heat, setHeat] = useState<PestHeatmap | null>(null);
  const [mandis, setMandis] = useState<Mandi[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [layers, setLayers] = useState({ fields: true, heat: true, mandis: true });
  const [heatRadius, setHeatRadius] = useState(25);
  const [mandiRadius, setMandiRadius] = useState(150);

  const [mode, setMode] = useState<Mode>("view");
  const [draft, setDraft] = useState<LatLng[]>([]);
  const [form, setForm] = useState<FieldFormState>(EMPTY_FORM);
  const [formError, setFormError] = useState<string | null>(null);
  const [drawError, setDrawError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [focus, setFocus] = useState<MapFocus | null>(null);
  const [me, setMe] = useState<LatLng | null>(null);
  const [locating, setLocating] = useState(false);

  const colors = overview?.colors?.length ? overview.colors : DEFAULT_COLORS;

  /* ---------------- data loading ---------------- */

  const loadCore = useCallback(async () => {
    const token = getToken();
    if (!token) {
      setLoading(false);
      return;
    }
    try {
      const [ov, list] = await Promise.all([
        apiGetFarmMapOverview(token),
        apiListFields(token),
      ]);
      setOverview(ov);
      setFields(list);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : t.loadError);
    } finally {
      setLoading(false);
    }
  }, [t.loadError]);

  useEffect(() => {
    void loadCore();
  }, [loadCore]);

  useEffect(() => {
    const token = getToken();
    if (!token || !overview) return;
    let cancelled = false;
    apiGetPestHeatmap(token, heatRadius)
      .then((h) => !cancelled && setHeat(h))
      .catch(() => !cancelled && setHeat(null));
    return () => {
      cancelled = true;
    };
    // Re-fetch when the centre could have moved (fields count) or radius changes.
  }, [heatRadius, overview]);

  useEffect(() => {
    const token = getToken();
    if (!token || !overview) return;
    let cancelled = false;
    apiGetNearbyMandis(token, mandiRadius, 15)
      .then((m) => !cancelled && setMandis(m.mandis))
      .catch(() => !cancelled && setMandis([]));
    return () => {
      cancelled = true;
    };
  }, [mandiRadius, overview]);

  /* ---------------- derived ---------------- */

  const draftArea = useMemo(() => polygonAreaSqM(draft), [draft]);
  const draftPerimeter = useMemo(() => polygonPerimeterM(draft), [draft]);

  const editingField = useMemo(
    () => fields.find((f) => f.id === form.id) ?? null,
    [fields, form.id],
  );

  /* ---------------- drawing ---------------- */

  const startDraw = () => {
    setForm({ ...EMPTY_FORM, color: colors[fields.length % colors.length] });
    setDraft([]);
    setDrawError(null);
    setFormError(null);
    setSelectedId(null);
    setLayers((l) => ({ ...l, fields: true }));
    setMode("draw");
  };

  const handleMapClick = useCallback((p: LatLng) => {
    setDrawError(null);
    setDraft((d) => (d.length >= 200 ? d : [...d, p]));
  }, []);

  const finishDraw = () => {
    if (draft.length < 3) {
      setDrawError(t.needThree);
      return;
    }
    setMode("form");
  };

  const cancelAll = () => {
    setMode("view");
    setDraft([]);
    setForm(EMPTY_FORM);
    setFormError(null);
    setDrawError(null);
  };

  const startEdit = (f: FarmField) => {
    setForm({
      id: f.id,
      name: f.name,
      crop: f.crop ?? "",
      soilType: f.soilType ?? "",
      irrigation: f.irrigation ?? "",
      color: f.color,
      notes: f.notes ?? "",
    });
    const pts = fromGeoPolygon(f.boundary);
    setDraft(pts);
    setFormError(null);
    setSelectedId(f.id);
    setFocus({ key: Date.now(), bounds: pts });
    setMode("form");
  };

  const redraw = () => {
    setDraft([]);
    setDrawError(null);
    setMode("draw");
  };

  const handleSave = async () => {
    if (!form.name.trim()) {
      setFormError(t.nameRequired);
      return;
    }
    if (draft.length < 3) {
      setFormError(t.needThree);
      return;
    }
    const token = getToken();
    if (!token) return;
    setSaving(true);
    setFormError(null);
    const payload = {
      name: form.name.trim(),
      crop: form.crop.trim() || null,
      boundary: toGeoPolygon(draft),
      soilType: form.soilType || null,
      irrigation: form.irrigation || null,
      color: form.color,
      notes: form.notes.trim() || null,
    };
    try {
      const saved = form.id
        ? await apiUpdateField(token, form.id, payload)
        : await apiCreateField(token, payload);
      setMode("view");
      setDraft([]);
      setForm(EMPTY_FORM);
      setSelectedId(saved.id);
      await loadCore();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : t.loadError);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (typeof window !== "undefined" && !window.confirm(t.deleteConfirm)) return;
    const token = getToken();
    if (!token) return;
    setDeletingId(id);
    try {
      await apiDeleteField(token, id);
      if (form.id === id) cancelAll();
      if (selectedId === id) setSelectedId(null);
      await loadCore();
    } catch (err) {
      setError(err instanceof Error ? err.message : t.loadError);
    } finally {
      setDeletingId(null);
    }
  };

  const zoomTo = (f: FarmField) => {
    setSelectedId(f.id);
    setLayers((l) => ({ ...l, fields: true }));
    setFocus({ key: Date.now(), bounds: fromGeoPolygon(f.boundary) });
  };

  const handleFieldClick = useCallback(
    (id: string) => {
      setSelectedId(id);
      const f = fields.find((x) => x.id === id);
      if (f && typeof document !== "undefined") {
        document
          .getElementById(`field-card-${id}`)
          ?.scrollIntoView({ behavior: "smooth", block: "nearest" });
      }
    },
    [fields],
  );

  const locateMe = () => {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      setNotice(t.locateUnsupported);
      return;
    }
    setLocating(true);
    setNotice(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const p: LatLng = [pos.coords.latitude, pos.coords.longitude];
        setMe(p);
        setFocus({ key: Date.now(), point: p, zoom: 17 });
        setLocating(false);
      },
      () => {
        setNotice(t.locateError);
        setLocating(false);
      },
      { enableHighAccuracy: true, timeout: 12000, maximumAge: 60000 },
    );
  };

  /* ---------------- render ---------------- */

  if (loading) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-emerald-600" />
      </div>
    );
  }

  if (error && !overview) {
    return (
      <Card className="mx-auto max-w-lg p-8 text-center">
        <p className="text-sm font-medium text-rose-700">{error}</p>
        <Button className="mt-4" onClick={() => { setLoading(true); void loadCore(); }}>
          <RefreshCw className="h-4 w-4" />
          {t.retry}
        </Button>
      </Card>
    );
  }

  const ov = overview;
  const centre: LatLng = ov ? [ov.centerLat, ov.centerLon] : [22.97, 78.65];
  const mappedPct = ov?.mappedPct ?? null;

  return (
    <section className="mx-auto flex w-full max-w-[1400px] flex-col gap-6">
      {/* ---------------- header ---------------- */}
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex items-center gap-3">
          <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-600 text-white">
            <MapIcon className="h-6 w-6" />
          </span>
          <div>
            <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">
              {t.title}
            </h1>
            <p className="text-sm text-slate-500">
              {ov?.locationLabel ? `${ov.locationLabel} · ` : ""}
              {t.subtitle}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" onClick={locateMe} disabled={locating}>
            {locating ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <LocateFixed className="h-4 w-4" />
            )}
            {locating ? t.locating : t.locateMe}
          </Button>
          <Button onClick={startDraw} disabled={mode === "draw"}>
            <PenLine className="h-4 w-4" />
            {t.drawField}
          </Button>
        </div>
      </header>

      {error ? (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700">
          {error}
        </div>
      ) : null}
      {notice ? (
        <div className="flex items-start justify-between gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm font-medium text-amber-800">
          <span>{notice}</span>
          <button type="button" onClick={() => setNotice(null)} aria-label={t.cancel}>
            <X className="h-4 w-4" />
          </button>
        </div>
      ) : null}
      {ov && (ov.centerSource === "state" || ov.centerSource === "india") ? (
        <div className="rounded-2xl border border-sky-200 bg-sky-50 px-4 py-3 text-sm text-sky-800">
          {ov.centerSource === "state" ? t.centreState : t.centreIndia}
        </div>
      ) : null}

      {/* ---------------- stats strip ---------------- */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatTile icon={<Ruler className="h-5 w-5" />} tone="emerald" label={t.mapped}>
          <p className="text-xl font-bold text-slate-900">
            {formatAcres(ov?.totalMappedAcres ?? 0)}{" "}
            <span className="text-sm font-medium text-slate-500">{t.acres}</span>
          </p>
          {ov?.profileLandAcres ? (
            <>
              <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-100">
                <div
                  className="h-full rounded-full bg-emerald-500"
                  style={{ width: `${Math.min(100, mappedPct ?? 0)}%` }}
                />
              </div>
              <p className="mt-1 text-xs text-slate-500">
                {Math.round(mappedPct ?? 0)}%{" "}
                {t.ofDeclared.replace("{n}", formatAcres(ov.profileLandAcres))}
              </p>
            </>
          ) : (
            <p className="mt-1 text-xs text-slate-500">{t.noDeclared}</p>
          )}
        </StatTile>
        <StatTile icon={<MapPin className="h-5 w-5" />} tone="sky" label={t.fieldsCount}>
          <p className="text-xl font-bold text-slate-900">{ov?.fieldsCount ?? 0}</p>
          <p className="mt-1 truncate text-xs text-slate-500">
            {ov?.crops.length ? ov.crops.join(", ") : "—"}
          </p>
        </StatTile>
        <StatTile icon={<Bug className="h-5 w-5" />} tone="amber" label={t.pestHotspots}>
          <p className="text-xl font-bold text-slate-900">{ov?.nearbyPestCells ?? 0}</p>
          <p className="mt-1 text-xs text-slate-500">
            {ov?.nearbyPestReports ?? 0} {t.reports}
          </p>
        </StatTile>
        <StatTile icon={<Store className="h-5 w-5" />} tone="violet" label={t.nearestMandi}>
          <p className="truncate text-base font-bold text-slate-900">
            {ov?.nearestMandi?.name ?? "—"}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {ov?.nearestMandi ? `${ov.nearestMandi.distanceKm} ${t.kmAway}` : ""}
          </p>
        </StatTile>
      </div>

      {/* ---------------- map + sidebar ---------------- */}
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="flex flex-col gap-3">
          {/* layer toggles */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-700">
              <Layers className="h-4 w-4" />
              {t.layers}:
            </span>
            <LayerToggle
              active={layers.fields}
              color="#16a34a"
              label={t.layerFields}
              onClick={() => setLayers((l) => ({ ...l, fields: !l.fields }))}
            />
            <LayerToggle
              active={layers.heat}
              color={HEAT_COLORS.high}
              label={t.layerHeat}
              onClick={() => setLayers((l) => ({ ...l, heat: !l.heat }))}
            />
            <LayerToggle
              active={layers.mandis}
              color="#1d4ed8"
              label={t.layerMandis}
              onClick={() => setLayers((l) => ({ ...l, mandis: !l.mandis }))}
            />
            {layers.heat ? (
              <RadiusSelect
                label={`${t.layerHeat} · ${t.radius}`}
                value={heatRadius}
                options={HEAT_RADII}
                onChange={setHeatRadius}
              />
            ) : null}
          </div>

          <div className="relative isolate h-[60vh] min-h-[380px] overflow-hidden rounded-3xl border border-slate-200 shadow-[0_10px_30px_rgba(15,23,42,0.05)] lg:h-[640px]">
            <LeafletMap
              center={centre}
              zoom={ov?.zoom ?? 5}
              fields={fields}
              showFields={layers.fields}
              hiddenFieldId={mode !== "view" ? form.id : null}
              selectedFieldId={selectedId}
              heatCells={heat?.cells ?? []}
              showHeat={layers.heat}
              mandis={mandis}
              showMandis={layers.mandis}
              drawMode={mode === "draw"}
              draft={mode === "view" ? [] : draft}
              draftColor={form.color}
              me={me}
              focus={focus}
              lang={lang}
              t={t}
              onMapClick={handleMapClick}
              onFieldClick={handleFieldClick}
            />

            {/* draw toolbar */}
            {mode === "draw" ? (
              <div className="absolute inset-x-3 top-3 z-[1000] rounded-2xl border border-emerald-200 bg-white/95 p-3 shadow-lg backdrop-blur sm:left-14 sm:right-auto sm:max-w-md">
                <p className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                  <Crosshair className="h-4 w-4 text-emerald-600" />
                  {t.drawHint}
                </p>
                <p className="mt-1 text-xs text-slate-600">
                  {draft.length} {t.points} · {t.liveArea}:{" "}
                  <b className="text-emerald-700">
                    {formatAcres(draftArea / SQ_M_PER_ACRE)} {t.acres}
                  </b>{" "}
                  · {t.perimeter}: {formatMetres(draftPerimeter)}
                </p>
                {drawError ? (
                  <p className="mt-1 text-xs font-medium text-rose-600">{drawError}</p>
                ) : null}
                <div className="mt-2 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => setDraft((d) => d.slice(0, -1))}
                    disabled={!draft.length}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
                  >
                    <Undo2 className="h-3.5 w-3.5" />
                    {t.undo}
                  </button>
                  <button
                    type="button"
                    onClick={finishDraw}
                    disabled={draft.length < 3}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-emerald-700 disabled:opacity-50"
                  >
                    <Check className="h-3.5 w-3.5" />
                    {t.finish}
                  </button>
                  <button
                    type="button"
                    onClick={() => (form.id ? setMode("form") : cancelAll())}
                    className="inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold text-slate-600 transition hover:bg-slate-100"
                  >
                    <X className="h-3.5 w-3.5" />
                    {t.cancel}
                  </button>
                </div>
              </div>
            ) : null}

            {/* legend */}
            <div className="pointer-events-none absolute bottom-6 left-3 z-[1000] rounded-2xl border border-slate-200 bg-white/95 px-3 py-2 text-[11px] text-slate-700 shadow backdrop-blur">
              <p className="mb-1 font-semibold text-slate-900">{t.legend}</p>
              <LegendRow swatch={<span className="h-3 w-3 rounded-sm border-2 border-emerald-600 bg-emerald-200" />} label={t.legendField} />
              <LegendRow swatch={<Dot color={HEAT_COLORS.low} />} label={t.legendLow} />
              <LegendRow swatch={<Dot color={HEAT_COLORS.medium} />} label={t.legendMedium} />
              <LegendRow swatch={<Dot color={HEAT_COLORS.high} />} label={t.legendHigh} />
              <LegendRow
                swatch={
                  <span className="flex h-3.5 w-3.5 items-center justify-center rounded-full bg-blue-700 text-[8px] font-bold text-white">
                    ₹
                  </span>
                }
                label={t.legendMandi}
              />
              {me ? <LegendRow swatch={<Dot color="#2563eb" />} label={t.legendMe} /> : null}
            </div>
          </div>
          {layers.heat && heat && heat.cells.length === 0 ? (
            <p className="text-xs text-slate-500">{t.noHeat}</p>
          ) : null}
        </div>

        {/* ---------------- sidebar ---------------- */}
        <aside className="flex flex-col gap-6">
          {mode === "form" ? (
            <Card className="p-5">
              <FieldForm
                form={form}
                onChange={setForm}
                areaSqM={draftArea}
                soilTypes={ov?.soilTypes.length ? ov.soilTypes : Object.keys(SOIL_LABELS)}
                irrigationTypes={
                  ov?.irrigationTypes.length
                    ? ov.irrigationTypes
                    : Object.keys(IRRIGATION_LABELS)
                }
                colors={colors}
                saving={saving}
                error={formError}
                lang={lang}
                t={t}
                onSubmit={() => void handleSave()}
                onCancel={cancelAll}
                onRedraw={redraw}
              />
            </Card>
          ) : null}

          <Card className="p-5">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-lg font-bold text-slate-900">{t.myFields}</h2>
              <span className="text-sm text-slate-500">{fields.length}</span>
            </div>
            {fields.length === 0 ? (
              <div className="mt-4 rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-5 text-center text-sm text-slate-500">
                <PenLine className="mx-auto mb-2 h-6 w-6 text-emerald-500" />
                {t.noFields}
              </div>
            ) : (
              <ul className="mt-4 flex max-h-[420px] flex-col gap-3 overflow-y-auto pr-1">
                {fields.map((f) => (
                  <li
                    key={f.id}
                    id={`field-card-${f.id}`}
                    className={cn(
                      "rounded-2xl border p-3 transition",
                      selectedId === f.id
                        ? "border-emerald-400 bg-emerald-50/60 ring-2 ring-emerald-100"
                        : "border-slate-200 bg-white",
                      editingField?.id === f.id && mode !== "view" && "opacity-60",
                    )}
                  >
                    <button
                      type="button"
                      onClick={() => zoomTo(f)}
                      className="flex w-full items-start gap-3 text-left"
                      title={t.zoom}
                    >
                      <span
                        className="mt-1 h-4 w-4 shrink-0 rounded"
                        style={{ backgroundColor: f.color }}
                      />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-semibold text-slate-900">
                          {f.name}
                        </span>
                        <span className="block text-xs text-slate-500">
                          {[f.crop, labelOf(SOIL_LABELS, f.soilType, lang), labelOf(IRRIGATION_LABELS, f.irrigation, lang)]
                            .filter(Boolean)
                            .join(" · ") || "—"}
                        </span>
                        <span className="mt-1 block text-sm font-semibold text-emerald-700">
                          {formatAcres(f.areaAcres)} {t.acres}
                          <span className="font-normal text-slate-500">
                            {" "}· {f.areaHectares.toFixed(2)} {t.hectares}
                            {f.bigha ? ` · ${f.bigha.bigha} ${t.bigha}` : ""}
                          </span>
                        </span>
                        {f.bigha ? (
                          <span className="block text-[11px] text-slate-400">
                            {t.bighaNote.replace("{n}", String(Math.round(f.bigha.sqMPerBigha)))}
                          </span>
                        ) : null}
                      </span>
                    </button>
                    <div className="mt-2 flex gap-1.5 border-t border-slate-100 pt-2">
                      <SmallAction onClick={() => zoomTo(f)} icon={<Crosshair className="h-3.5 w-3.5" />} label={t.zoom} />
                      <SmallAction onClick={() => startEdit(f)} icon={<Pencil className="h-3.5 w-3.5" />} label={t.edit} />
                      <SmallAction
                        onClick={() => void handleDelete(f.id)}
                        icon={
                          deletingId === f.id ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <Trash2 className="h-3.5 w-3.5" />
                          )
                        }
                        label={t.delete}
                        danger
                      />
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          <Card className="p-5">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-lg font-bold text-slate-900">{t.nearbyMandis}</h2>
              <RadiusSelect
                label={t.radius}
                value={mandiRadius}
                options={MANDI_RADII}
                onChange={setMandiRadius}
              />
            </div>
            {mandis.length === 0 ? (
              <p className="mt-3 text-sm text-slate-500">{t.noMandis}</p>
            ) : (
              <ul className="mt-3 flex max-h-[320px] flex-col divide-y divide-slate-100 overflow-y-auto">
                {mandis.map((m) => (
                  <li key={m.name} className="flex items-start justify-between gap-3 py-2.5">
                    <button
                      type="button"
                      className="min-w-0 text-left"
                      onClick={() => {
                        setLayers((l) => ({ ...l, mandis: true }));
                        setFocus({ key: Date.now(), point: [m.lat, m.lon], zoom: 13 });
                      }}
                    >
                      <span className="block truncate text-sm font-semibold text-slate-900">
                        {m.name}
                      </span>
                      <span className="block truncate text-xs text-slate-500">
                        {m.district} · {m.commodities.slice(0, 3).join(", ")}
                      </span>
                    </button>
                    <div className="flex shrink-0 flex-col items-end gap-1">
                      <span className="text-xs font-semibold text-emerald-700">
                        {m.distanceKm} km
                      </span>
                      <a
                        href={m.directionsUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-xs font-medium text-sky-700 hover:underline"
                      >
                        <Navigation className="h-3 w-3" />
                        {t.directions}
                      </a>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </aside>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Small presentational pieces                                         */
/* ------------------------------------------------------------------ */

const TONES: Record<string, string> = {
  emerald: "bg-emerald-50 text-emerald-700",
  sky: "bg-sky-50 text-sky-700",
  amber: "bg-amber-50 text-amber-700",
  violet: "bg-violet-50 text-violet-700",
};

function StatTile({
  icon,
  tone,
  label,
  children,
}: {
  icon: React.ReactNode;
  tone: keyof typeof TONES;
  label: string;
  children: React.ReactNode;
}) {
  return (
    <Card className="p-4">
      <div className="flex items-center gap-2">
        <span className={cn("inline-flex h-8 w-8 items-center justify-center rounded-xl", TONES[tone])}>
          {icon}
        </span>
        <span className="text-xs font-medium text-slate-500">{label}</span>
      </div>
      <div className="mt-2">{children}</div>
    </Card>
  );
}

function LayerToggle({
  active,
  color,
  label,
  onClick,
}: {
  active: boolean;
  color: string;
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        "inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-semibold transition",
        active
          ? "border-emerald-300 bg-emerald-50 text-emerald-800"
          : "border-slate-200 bg-white text-slate-500 hover:bg-slate-50",
      )}
    >
      <span
        className="h-2.5 w-2.5 rounded-full"
        style={{ backgroundColor: active ? color : "#cbd5e1" }}
      />
      {label}
    </button>
  );
}

function RadiusSelect({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: number;
  options: number[];
  onChange: (v: number) => void;
}) {
  return (
    <label className="inline-flex items-center gap-1.5 text-xs text-slate-500">
      <span className="sr-only sm:not-sr-only">{label}</span>
      <select
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="rounded-xl border border-slate-200 bg-white px-2 py-1 text-xs font-semibold text-slate-700 outline-none focus:border-emerald-500"
        aria-label={label}
      >
        {options.map((o) => (
          <option key={o} value={o}>
            {o} km
          </option>
        ))}
      </select>
    </label>
  );
}

function SmallAction({
  onClick,
  icon,
  label,
  danger,
}: {
  onClick: () => void;
  icon: React.ReactNode;
  label: string;
  danger?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium transition",
        danger
          ? "text-rose-600 hover:bg-rose-50"
          : "text-slate-600 hover:bg-slate-100",
      )}
    >
      {icon}
      {label}
    </button>
  );
}

function Dot({ color }: { color: string }) {
  return (
    <span
      className="h-3 w-3 rounded-full"
      style={{ backgroundColor: color, opacity: 0.8 }}
    />
  );
}

function LegendRow({ swatch, label }: { swatch: React.ReactNode; label: string }) {
  return (
    <div className="flex items-center gap-2 py-0.5">
      {swatch}
      <span>{label}</span>
    </div>
  );
}
