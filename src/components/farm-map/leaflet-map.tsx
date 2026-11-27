"use client";

/**
 * Imperative Leaflet map for the farm-map page.
 *
 * Loaded only in the browser via `next/dynamic({ ssr: false })` because
 * Leaflet touches `window` at import time. Uses vector layers and `divIcon`s
 * only (no default marker PNGs, which break under bundlers). Every layer is a
 * `LayerGroup` that is cleared and redrawn when its props change — simple and
 * fast at farm scale (a few fields, a few dozen heat cells and mandis).
 *
 * User-entered text (field names) is inserted with `textContent`, never as
 * HTML. Popup HTML is built only from server-curated values and is escaped.
 */

import "leaflet/dist/leaflet.css";

import L from "leaflet";
import { useEffect, useRef } from "react";

import type { FarmField, Mandi, PestHeatCell } from "@/lib/farm-map-client";
import type { Lang } from "@/lib/use-language";

import { fromGeoPolygon, formatAcres, type LatLng } from "./geo";
import { HEAT_COLORS, type FarmMapStrings } from "./strings";

export interface MapFocus {
  key: number;
  bounds?: LatLng[];
  point?: LatLng;
  zoom?: number;
}

export interface LeafletMapProps {
  center: LatLng;
  zoom: number;
  fields: FarmField[];
  showFields: boolean;
  hiddenFieldId: string | null;
  selectedFieldId: string | null;
  heatCells: PestHeatCell[];
  showHeat: boolean;
  mandis: Mandi[];
  showMandis: boolean;
  drawMode: boolean;
  draft: LatLng[];
  draftColor: string;
  me: LatLng | null;
  focus: MapFocus | null;
  lang: Lang;
  t: FarmMapStrings;
  onMapClick: (point: LatLng) => void;
  onFieldClick: (id: string) => void;
}

const OSM_URL = "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png";
const OSM_ATTRIBUTION =
  '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a> contributors';

function esc(value: string | number): string {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

const MANDI_ICON = L.divIcon({
  className: "",
  iconSize: [30, 30],
  iconAnchor: [15, 15],
  popupAnchor: [0, -14],
  html: '<div style="width:30px;height:30px;border-radius:9999px;background:#1d4ed8;border:3px solid #fff;box-shadow:0 2px 6px rgba(15,23,42,.35);display:flex;align-items:center;justify-content:center;color:#fff;font:700 14px/1 system-ui,sans-serif">₹</div>',
});

export default function LeafletMap(props: LeafletMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const groupsRef = useRef<{
    fields: L.LayerGroup;
    heat: L.LayerGroup;
    mandis: L.LayerGroup;
    draft: L.LayerGroup;
    me: L.LayerGroup;
  } | null>(null);

  // Latest callbacks / mode without re-binding Leaflet handlers.
  const onMapClickRef = useRef(props.onMapClick);
  const onFieldClickRef = useRef(props.onFieldClick);
  const drawModeRef = useRef(props.drawMode);
  onMapClickRef.current = props.onMapClick;
  onFieldClickRef.current = props.onFieldClick;
  drawModeRef.current = props.drawMode;

  /* ---------------- init once ---------------- */
  useEffect(() => {
    const el = containerRef.current;
    if (!el || mapRef.current) return;
    const map = L.map(el, {
      center: props.center,
      zoom: props.zoom,
      zoomControl: true,
      attributionControl: true,
    });
    L.tileLayer(OSM_URL, {
      attribution: OSM_ATTRIBUTION,
      maxZoom: 19,
      subdomains: ["a", "b", "c"],
    }).addTo(map);

    groupsRef.current = {
      heat: L.layerGroup().addTo(map),
      fields: L.layerGroup().addTo(map),
      mandis: L.layerGroup().addTo(map),
      draft: L.layerGroup().addTo(map),
      me: L.layerGroup().addTo(map),
    };

    map.on("click", (e: L.LeafletMouseEvent) => {
      if (drawModeRef.current) {
        onMapClickRef.current([e.latlng.lat, e.latlng.lng]);
      }
    });

    mapRef.current = map;

    const ro =
      typeof ResizeObserver !== "undefined"
        ? new ResizeObserver(() => map.invalidateSize())
        : null;
    ro?.observe(el);

    return () => {
      ro?.disconnect();
      map.remove();
      mapRef.current = null;
      groupsRef.current = null;
    };
    // Initial centre/zoom only; later moves go through `focus`.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /* ---------------- draw-mode cursor & dblclick ---------------- */
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    map.getContainer().style.cursor = props.drawMode ? "crosshair" : "";
    if (props.drawMode) map.doubleClickZoom.disable();
    else map.doubleClickZoom.enable();
  }, [props.drawMode]);

  /* ---------------- fields ---------------- */
  useEffect(() => {
    const group = groupsRef.current?.fields;
    if (!group) return;
    group.clearLayers();
    if (!props.showFields) return;
    for (const f of props.fields) {
      if (f.id === props.hiddenFieldId) continue;
      const pts = fromGeoPolygon(f.boundary);
      if (pts.length < 3) continue;
      const selected = f.id === props.selectedFieldId;
      const poly = L.polygon(pts, {
        color: f.color,
        weight: selected ? 4 : 2,
        fillColor: f.color,
        fillOpacity: selected ? 0.45 : 0.25,
      });
      const tip = document.createElement("div");
      const strong = document.createElement("strong");
      strong.textContent = f.name;
      tip.appendChild(strong);
      const sub = document.createElement("div");
      sub.textContent = `${formatAcres(f.areaAcres)} ${props.t.acres}${f.crop ? ` · ${f.crop}` : ""}`;
      tip.appendChild(sub);
      poly.bindTooltip(tip, { sticky: true, direction: "top" });
      poly.on("click", () => {
        if (!drawModeRef.current) onFieldClickRef.current(f.id);
      });
      poly.addTo(group);
    }
  }, [
    props.fields,
    props.showFields,
    props.hiddenFieldId,
    props.selectedFieldId,
    props.t,
  ]);

  /* ---------------- pest heatmap ---------------- */
  useEffect(() => {
    const group = groupsRef.current?.heat;
    if (!group) return;
    group.clearLayers();
    if (!props.showHeat) return;
    const { t, lang } = props;
    for (const c of props.heatCells) {
      const color = HEAT_COLORS[c.level];
      const circle = L.circle([c.lat, c.lon], {
        radius: c.sizeKm * 1000 * 0.62,
        color,
        weight: 1,
        fillColor: color,
        fillOpacity: 0.2 + 0.45 * c.intensity,
        interactive: !props.drawMode,
      });
      const pest = lang === "hi" ? c.topPestNameHi : c.topPestName;
      const date = new Date(c.latestObservedOn).toLocaleDateString(
        lang === "hi" ? "hi-IN" : "en-IN",
        { day: "numeric", month: "short" },
      );
      circle.bindPopup(
        `<div style="min-width:180px;font-family:system-ui,sans-serif">
          <div style="font-weight:700;font-size:14px;color:${color}">${esc(c.reportCount)} ${esc(t.heatPopupReports)}</div>
          <div style="margin-top:6px;font-size:13px"><span style="color:#64748b">${esc(t.heatPopupTop)}:</span> <b>${esc(pest)}</b></div>
          <div style="font-size:13px"><span style="color:#64748b">${esc(t.heatPopupLatest)}:</span> ${esc(date)} · ${esc(c.distanceKm)} ${esc(t.kmAway)}</div>
          <div style="margin-top:6px;font-size:11px;color:#94a3b8">${esc(t.heatPrivacy)}</div>
        </div>`,
      );
      circle.addTo(group);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [props.heatCells, props.showHeat, props.drawMode, props.lang, props.t]);

  /* ---------------- mandis ---------------- */
  useEffect(() => {
    const group = groupsRef.current?.mandis;
    if (!group) return;
    group.clearLayers();
    if (!props.showMandis) return;
    const { t } = props;
    for (const m of props.mandis) {
      const marker = L.marker([m.lat, m.lon], {
        icon: MANDI_ICON,
        interactive: !props.drawMode,
        keyboard: !props.drawMode,
        title: m.name,
      });
      marker.bindPopup(
        `<div style="min-width:200px;font-family:system-ui,sans-serif">
          <div style="font-weight:700;font-size:14px;color:#0f172a">${esc(m.name)}</div>
          <div style="font-size:12px;color:#64748b">${esc(m.district)}, ${esc(m.state)}</div>
          <div style="margin-top:6px;font-size:13px;font-weight:600;color:#047857">${esc(m.distanceKm)} ${esc(t.kmAway)}</div>
          <div style="margin-top:4px;font-size:12px;color:#334155"><span style="color:#64748b">${esc(t.commodities)}:</span> ${esc(m.commodities.join(", "))}</div>
          <a href="${esc(m.directionsUrl)}" target="_blank" rel="noopener noreferrer"
             style="display:inline-block;margin-top:8px;padding:6px 12px;border-radius:10px;background:#059669;color:#fff;font-size:12px;font-weight:600;text-decoration:none">${esc(t.directions)} ↗</a>
        </div>`,
      );
      marker.addTo(group);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [props.mandis, props.showMandis, props.drawMode, props.t]);

  /* ---------------- draft polygon ---------------- */
  useEffect(() => {
    const group = groupsRef.current?.draft;
    if (!group) return;
    group.clearLayers();
    const pts = props.draft;
    if (!pts.length) return;
    const color = props.draftColor;
    if (pts.length >= 3) {
      L.polygon(pts, {
        color,
        weight: 3,
        dashArray: props.drawMode ? "6 6" : undefined,
        fillColor: color,
        fillOpacity: 0.3,
        interactive: false,
      }).addTo(group);
    } else if (pts.length === 2) {
      L.polyline(pts, { color, weight: 3, dashArray: "6 6", interactive: false }).addTo(group);
    }
    pts.forEach((p, i) => {
      L.circleMarker(p, {
        radius: i === 0 ? 7 : 5,
        color: "#ffffff",
        weight: 2,
        fillColor: i === pts.length - 1 ? "#0f172a" : color,
        fillOpacity: 1,
        interactive: false,
      }).addTo(group);
    });
  }, [props.draft, props.draftColor, props.drawMode]);

  /* ---------------- me ---------------- */
  useEffect(() => {
    const group = groupsRef.current?.me;
    if (!group) return;
    group.clearLayers();
    if (!props.me) return;
    L.circleMarker(props.me, {
      radius: 14,
      color: "#2563eb",
      weight: 0,
      fillColor: "#3b82f6",
      fillOpacity: 0.2,
      interactive: false,
    }).addTo(group);
    L.circleMarker(props.me, {
      radius: 7,
      color: "#ffffff",
      weight: 3,
      fillColor: "#2563eb",
      fillOpacity: 1,
      interactive: false,
    }).addTo(group);
  }, [props.me]);

  /* ---------------- focus (fit / fly) ---------------- */
  useEffect(() => {
    const map = mapRef.current;
    const focus = props.focus;
    if (!map || !focus) return;
    if (focus.bounds && focus.bounds.length) {
      map.fitBounds(L.latLngBounds(focus.bounds), {
        padding: [40, 40],
        maxZoom: 18,
      });
    } else if (focus.point) {
      map.flyTo(focus.point, focus.zoom ?? 16, { duration: 0.8 });
    }
    // Only re-run when a new focus request (key) arrives.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [props.focus?.key]);

  return (
    <div
      ref={containerRef}
      className="h-full w-full"
      role="application"
      aria-label={props.t.title}
    />
  );
}
