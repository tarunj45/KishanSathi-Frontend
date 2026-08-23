"use client";

import Link from "next/link";
import {
  Droplets,
  Languages,
  Mail,
  MapPin,
  Phone,
  Ruler,
  Sprout,
  UserRound,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { FarmerAvatar } from "@/components/ui/farmer-avatar";
import { useAuth } from "@/lib/use-auth";
import { useFarmProfile, formatFarmLocation } from "@/lib/use-farm-profile";
import { useLanguage } from "@/lib/use-language";
import { getDisplayName } from "@/lib/user-display";

const strings = {
  en: {
    eyebrow: "Farmer profile",
    edit: "Edit profile",
    loading: "Loading your profile...",
    contact: "Contact",
    farm: "Farm details",
    mobile: "Mobile",
    email: "Email",
    location: "Location",
    land: "Land size",
    soil: "Soil type",
    crops: "Primary crops",
    irrigation: "Irrigation source",
    language: "Language",
    notSet: "Not set",
    acres: "acres",
    completion: "Profile completion",
  },
  hi: {
    eyebrow: "किसान प्रोफ़ाइल",
    edit: "प्रोफ़ाइल संपादित करें",
    loading: "आपकी प्रोफ़ाइल लोड हो रही है...",
    contact: "संपर्क",
    farm: "खेत का विवरण",
    mobile: "मोबाइल",
    email: "ईमेल",
    location: "स्थान",
    land: "भूमि का आकार",
    soil: "मिट्टी का प्रकार",
    crops: "मुख्य फसलें",
    irrigation: "सिंचाई स्रोत",
    language: "भाषा",
    notSet: "सेट नहीं",
    acres: "एकड़",
    completion: "प्रोफ़ाइल पूर्णता",
  },
} as const;

export function ProfileView() {
  const { lang } = useLanguage();
  const { user } = useAuth();
  const { profile, loading } = useFarmProfile();
  const t = strings[lang];

  const name = getDisplayName(user);
  const location = formatFarmLocation(profile);

  const farmRows = [
    {
      label: t.location,
      value: location || t.notSet,
      icon: MapPin,
    },
    {
      label: t.land,
      value: profile?.land_size_acres
        ? `${profile.land_size_acres} ${t.acres}`
        : t.notSet,
      icon: Ruler,
    },
    {
      label: t.soil,
      value: profile?.soil_type || t.notSet,
      icon: Sprout,
    },
    {
      label: t.crops,
      value:
        profile?.primary_crops && profile.primary_crops.length > 0
          ? profile.primary_crops.join(", ")
          : t.notSet,
      icon: Sprout,
    },
    {
      label: t.irrigation,
      value: profile?.irrigation_source || t.notSet,
      icon: Droplets,
    },
  ];

  const contactRows = [
    { label: t.mobile, value: user?.mobile || t.notSet, icon: Phone },
    { label: t.email, value: user?.email || t.notSet, icon: Mail },
    {
      label: t.language,
      value: (user?.language_pref || "en") === "hi" ? "हिंदी" : "English",
      icon: Languages,
    },
  ];

  // Simple completion score across the key fields.
  const filled = [
    user?.fullName,
    user?.mobile,
    user?.email,
    profile?.district,
    profile?.land_size_acres,
    profile?.soil_type,
    profile?.primary_crops?.length,
    profile?.irrigation_source,
  ].filter(Boolean).length;
  const completion = Math.round((filled / 8) * 100);

  return (
    <section className="mx-auto flex max-w-6xl flex-col gap-6">
      <Card className="p-6 sm:p-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <FarmerAvatar className="h-16 w-16" />
            <div>
              <Badge>{t.eyebrow}</Badge>
              <h1 className="mt-2 text-2xl font-bold text-slate-900 sm:text-3xl">
                {name}
              </h1>
              {location ? (
                <p className="mt-1 inline-flex items-center gap-1 text-sm text-slate-600">
                  <MapPin className="h-4 w-4 text-emerald-600" />
                  {location}
                </p>
              ) : null}
            </div>
          </div>
          <Link href="/onboarding?next=/profile">
            <Button>
              <UserRound className="h-4 w-4" />
              {t.edit}
            </Button>
          </Link>
        </div>

        {!loading ? (
          <div className="mt-6">
            <div className="mb-2 flex items-center justify-between text-sm">
              <span className="font-medium text-slate-700">{t.completion}</span>
              <span className="font-semibold text-slate-900">{completion}%</span>
            </div>
            <div className="h-2 rounded-full bg-slate-100">
              <div
                className="h-2 rounded-full bg-emerald-600 transition-all"
                style={{ width: `${completion}%` }}
              />
            </div>
          </div>
        ) : null}
      </Card>

      {loading ? (
        <Card className="p-8 text-center text-sm text-slate-500">{t.loading}</Card>
      ) : (
        <div className="grid gap-6 lg:grid-cols-2">
          <Card className="p-6">
            <p className="text-sm font-semibold text-emerald-700">{t.contact}</p>
            <div className="mt-4 space-y-3">
              {contactRows.map((row) => {
                const Icon = row.icon;
                return (
                  <div
                    key={row.label}
                    className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-4"
                  >
                    <Icon className="h-4 w-4 shrink-0 text-emerald-600" />
                    <div className="min-w-0">
                      <p className="text-xs text-slate-500">{row.label}</p>
                      <p className="truncate text-sm font-semibold text-slate-900">
                        {row.value}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </Card>

          <Card className="p-6">
            <p className="text-sm font-semibold text-emerald-700">{t.farm}</p>
            <div className="mt-4 space-y-3">
              {farmRows.map((row) => {
                const Icon = row.icon;
                return (
                  <div
                    key={row.label}
                    className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-4"
                  >
                    <Icon className="h-4 w-4 shrink-0 text-emerald-600" />
                    <div className="min-w-0">
                      <p className="text-xs text-slate-500">{row.label}</p>
                      <p className="truncate text-sm font-semibold text-slate-900">
                        {row.value}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </Card>
        </div>
      )}
    </section>
  );
}
