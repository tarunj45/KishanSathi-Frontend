import { DiseaseWorkspace } from "@/components/disease/disease-workspace";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { getModuleSummary } from "@/lib/api";

export default async function DiseaseDetectionPage() {
  const summary = await getModuleSummary("disease-detection");

  return (
    <section className="mx-auto flex w-full max-w-3xl flex-col gap-5">
      <Card className="p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-1">
            <Badge>Farmer advisory screen</Badge>
            <h1 className="text-xl font-semibold text-slate-900 sm:text-2xl">
              {summary.title}
            </h1>
          </div>
          <div className="rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-medium text-emerald-900">
            AI-powered · any crop
          </div>
        </div>
      </Card>

      <DiseaseWorkspace />
    </section>
  );
}
