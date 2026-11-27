"use client";

import { ArrowBigUp, Flame, MessageCircle, ShieldCheck, Sprout, TrendingUp, Users } from "lucide-react";

import { Card } from "@/components/ui/card";
import {
  categoryChip,
  categoryLabels,
  type CommunityStrings,
} from "@/components/community/community-strings";
import type { ForumCategory, ForumStats, ForumTrending } from "@/lib/community-client";
import type { Lang } from "@/lib/use-language";
import { cn } from "@/lib/utils";

interface TrendingPanelProps {
  lang: Lang;
  t: CommunityStrings;
  trending: ForumTrending | null;
  stats: ForumStats | null;
  loading: boolean;
  onCategory: (category: ForumCategory) => void;
  onCrop: (crop: string) => void;
  onOpen: (id: string) => void;
}

function isCategory(key: string): key is ForumCategory {
  return key in categoryChip;
}

/**
 * Sidebar: community stats, the farmer's own activity, this week's top topics
 * and crops (tap to filter), open questions that need help, and guidelines.
 */
export function TrendingPanel({
  lang,
  t,
  trending,
  stats,
  loading,
  onCategory,
  onCrop,
  onOpen,
}: TrendingPanelProps) {
  const statTiles = stats
    ? [
        { label: t.statsQuestions, value: stats.totalPosts },
        { label: t.statsAnswers, value: stats.totalReplies },
        { label: t.statsSolved, value: `${stats.solvedPct}%` },
        { label: t.statsMembers, value: stats.members },
      ]
    : [];

  const empty =
    trending &&
    trending.topCategories.length === 0 &&
    trending.topCrops.length === 0 &&
    trending.hotQuestions.length === 0;

  return (
    <aside className="flex flex-col gap-4">
      <Card className="p-5">
        {loading && !stats ? (
          <div className="grid grid-cols-2 gap-3">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="h-14 animate-pulse rounded-2xl bg-slate-100" />
            ))}
          </div>
        ) : stats ? (
          <>
            <div className="grid grid-cols-2 gap-3">
              {statTiles.map((tile) => (
                <div key={tile.label} className="rounded-2xl bg-emerald-50/60 px-3 py-2.5">
                  <p className="text-lg font-bold tabular-nums text-slate-900">{tile.value}</p>
                  <p className="text-xs font-medium text-slate-500">{tile.label}</p>
                </div>
              ))}
            </div>
            <div className="mt-4 border-t border-slate-100 pt-3">
              <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-slate-500">
                <Users className="h-3.5 w-3.5" aria-hidden />
                {t.myActivity}
              </p>
              <p className="mt-1.5 text-sm text-slate-700">
                {t.myPosts(stats.myPosts)} · {t.myReplies(stats.myReplies)} ·{" "}
                {t.myUpvotes(stats.myUpvotesReceived)}
              </p>
            </div>
          </>
        ) : null}
      </Card>

      <Card className="p-5">
        <h2 className="flex items-center gap-2 text-sm font-bold text-slate-900">
          <TrendingUp className="h-4 w-4 text-emerald-600" aria-hidden />
          {t.trendingTitle}
        </h2>

        {loading && !trending ? (
          <div className="mt-4 space-y-2">
            {[0, 1, 2].map((i) => (
              <div key={i} className="h-8 animate-pulse rounded-xl bg-slate-100" />
            ))}
          </div>
        ) : empty || !trending ? (
          <p className="mt-3 text-sm text-slate-500">{t.noTrending}</p>
        ) : (
          <div className="mt-4 flex flex-col gap-5">
            {trending.topCategories.length > 0 ? (
              <div>
                <p className="text-xs font-semibold text-slate-500">{t.topTopics}</p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {trending.topCategories.map((c) =>
                    isCategory(c.key) ? (
                      <button
                        key={c.key}
                        type="button"
                        onClick={() => onCategory(c.key as ForumCategory)}
                        className={cn(
                          "rounded-full border px-2.5 py-1 text-xs font-semibold transition hover:opacity-80",
                          categoryChip[c.key as ForumCategory],
                        )}
                      >
                        {categoryLabels[lang][c.key as ForumCategory]} · {c.count}
                      </button>
                    ) : null,
                  )}
                </div>
              </div>
            ) : null}

            {trending.topCrops.length > 0 ? (
              <div>
                <p className="text-xs font-semibold text-slate-500">{t.topCrops}</p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {trending.topCrops.map((c) => (
                    <button
                      key={c.key}
                      type="button"
                      onClick={() => onCrop(c.key)}
                      className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 transition hover:border-emerald-300"
                    >
                      <Sprout className="h-3 w-3 text-emerald-600" aria-hidden />
                      {c.key} · {c.count}
                    </button>
                  ))}
                </div>
              </div>
            ) : null}

            {trending.hotQuestions.length > 0 ? (
              <div>
                <p className="flex items-center gap-1 text-xs font-semibold text-slate-500">
                  <Flame className="h-3.5 w-3.5 text-orange-500" aria-hidden />
                  {t.hotQuestions}
                </p>
                <ul className="mt-2 flex flex-col gap-1">
                  {trending.hotQuestions.map((q) => (
                    <li key={q.id}>
                      <button
                        type="button"
                        onClick={() => onOpen(q.id)}
                        className="w-full rounded-xl px-2 py-2 text-left transition hover:bg-emerald-50"
                      >
                        <p className="line-clamp-2 text-sm font-semibold text-slate-800">{q.title}</p>
                        <p className="mt-0.5 flex items-center gap-3 text-xs text-slate-400">
                          <span className="inline-flex items-center gap-0.5">
                            <ArrowBigUp className="h-3.5 w-3.5" aria-hidden />
                            {q.upvotes}
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <MessageCircle className="h-3 w-3" aria-hidden />
                            {q.replyCount}
                          </span>
                        </p>
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
          </div>
        )}
      </Card>

      <Card className="p-5">
        <h2 className="flex items-center gap-2 text-sm font-bold text-slate-900">
          <ShieldCheck className="h-4 w-4 text-emerald-600" aria-hidden />
          {t.guidelines}
        </h2>
        <ul className="mt-2 list-disc space-y-1 pl-5 text-xs leading-5 text-slate-600">
          {t.guidelineItems.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      </Card>
    </aside>
  );
}
