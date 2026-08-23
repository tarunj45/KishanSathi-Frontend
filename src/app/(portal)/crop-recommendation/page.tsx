import { Sprout } from "lucide-react";

import { CropAdvisory } from "@/components/crop/crop-advisory";

export default function CropRecommendationPage() {
  return (
    <section className="mx-auto flex max-w-6xl flex-col gap-5">
      {/* Compact header — small and light on text. */}
      <div className="flex items-center gap-3">
        <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-emerald-600 text-white shadow-sm">
          <Sprout className="h-5 w-5" />
        </span>
        <div>
          <h1 className="text-xl font-semibold text-slate-900">
            Crop Advisory
          </h1>
          <p className="text-sm text-slate-500">
            Tailored to your farm and area
          </p>
        </div>
      </div>

      <CropAdvisory />
    </section>
  );
}
