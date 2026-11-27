import { CropAdvisory, CropAdvisoryHeader } from "@/components/crop/crop-advisory";

export default function CropRecommendationPage() {
  return (
    <section className="mx-auto flex max-w-6xl flex-col gap-5">
      {/* Compact header — small and light on text. */}
      <CropAdvisoryHeader />

      <CropAdvisory />
    </section>
  );
}
