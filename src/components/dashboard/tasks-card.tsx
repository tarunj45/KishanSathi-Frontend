"use client";

import { CheckCircle2 } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { toneStyles } from "@/components/dashboard/tone";
import type { Task } from "@/lib/types";
import type { Lang } from "@/lib/use-language";

const strings = {
  en: { title: "Suggested tasks", subtitle: "Based on today's conditions" },
  hi: { title: "सुझाए गए कार्य", subtitle: "आज की स्थिति के आधार पर" },
} as const;

interface TasksCardProps {
  tasks: Task[];
  lang: Lang;
}

export function TasksCard({ tasks, lang }: TasksCardProps) {
  const t = strings[lang];

  return (
    <Card className="p-5 sm:p-6">
      <p className="text-sm font-semibold text-emerald-700">{t.title}</p>
      <p className="text-xs text-slate-500">{t.subtitle}</p>

      <div className="mt-4 space-y-3">
        {tasks.map((task) => (
          <div
            key={task.title}
            className="flex items-start gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-4"
          >
            <span
              className={`mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${toneStyles[task.tone]}`}
            >
              <CheckCircle2 className="h-4 w-4" />
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-2">
                <p className="text-sm font-semibold text-slate-900">
                  {task.title}
                </p>
                <Badge className="border-slate-200 bg-white text-slate-600">
                  {task.due}
                </Badge>
              </div>
              <p className="mt-1 text-sm leading-6 text-slate-600">
                {task.detail}
              </p>
            </div>
          </div>
        ))}
      </div>
    </Card>
  );
}
