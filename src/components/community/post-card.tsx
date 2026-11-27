"use client";

import { ArrowBigUp, CheckCircle2, ImageIcon, MessageCircle, Sparkles } from "lucide-react";

import { Card } from "@/components/ui/card";
import {
  authorLabel,
  categoryChip,
  categoryLabels,
  type CommunityStrings,
} from "@/components/community/community-strings";
import type { ForumPostSummary } from "@/lib/community-client";
import { formatRelativeTime } from "@/lib/notification-format";
import type { Lang } from "@/lib/use-language";
import { cn } from "@/lib/utils";

interface PostCardProps {
  post: ForumPostSummary;
  lang: Lang;
  t: CommunityStrings;
  mounted: boolean;
  onOpen: (id: string) => void;
  onVote: (post: ForumPostSummary) => void;
  voting?: boolean;
}

/**
 * One question in the feed: upvote rail, title, excerpt, category/crop chips,
 * thumbnail, and solved / AI-answered badges. The whole card opens the detail.
 */
export function PostCard({ post, lang, t, mounted, onOpen, onVote, voting }: PostCardProps) {
  const canVote = !post.author.isMe;
  return (
    <Card className="flex gap-3 p-4 transition hover:border-emerald-200 sm:gap-4 sm:p-5">
      <div className="flex w-11 shrink-0 flex-col items-center gap-0.5">
        <button
          type="button"
          onClick={() => onVote(post)}
          disabled={!canVote || voting}
          aria-pressed={post.myVote}
          aria-label={post.myVote ? t.upvoted : t.upvote}
          title={post.myVote ? t.upvoted : t.upvote}
          className={cn(
            "inline-flex h-10 w-10 items-center justify-center rounded-xl border transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 disabled:cursor-default",
            post.myVote
              ? "border-emerald-600 bg-emerald-600 text-white"
              : "border-slate-200 bg-white text-slate-500 hover:border-emerald-300 hover:text-emerald-700",
            !canVote && "opacity-60",
          )}
        >
          <ArrowBigUp className="h-5 w-5" aria-hidden />
        </button>
        <span className="text-sm font-bold tabular-nums text-slate-800">{post.upvotes}</span>
      </div>

      <button
        type="button"
        onClick={() => onOpen(post.id)}
        className="flex min-w-0 flex-1 gap-3 rounded-xl text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
      >
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <span
              className={cn(
                "rounded-full border px-2 py-0.5 text-[11px] font-semibold",
                categoryChip[post.category],
              )}
            >
              {categoryLabels[lang][post.category]}
            </span>
            {post.crop ? (
              <span className="rounded-full border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] font-semibold text-slate-600">
                {post.crop}
              </span>
            ) : null}
            {post.isSolved ? (
              <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[11px] font-bold text-emerald-700">
                <CheckCircle2 className="h-3 w-3" aria-hidden />
                {t.solved}
              </span>
            ) : null}
            {post.hasAiAnswer ? (
              <span className="inline-flex items-center gap-1 rounded-full border border-violet-200 bg-violet-50 px-2 py-0.5 text-[11px] font-semibold text-violet-700">
                <Sparkles className="h-3 w-3" aria-hidden />
                {t.aiAnswered}
              </span>
            ) : null}
          </div>
          <h3 className="mt-2 line-clamp-2 text-base font-bold leading-snug text-slate-900">
            {post.title}
          </h3>
          <p className="mt-1 line-clamp-2 text-sm leading-6 text-slate-600">{post.excerpt}</p>
          <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-medium text-slate-400">
            <span className="text-slate-500">{authorLabel(post.author, t)}</span>
            {mounted ? <span>{formatRelativeTime(post.createdAt, lang)}</span> : null}
            <span className="inline-flex items-center gap-1">
              <MessageCircle className="h-3.5 w-3.5" aria-hidden />
              {t.replies(post.replyCount)}
            </span>
          </div>
        </div>

        {post.imageThumb ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={post.imageThumb}
            alt={t.photo}
            className="h-16 w-16 shrink-0 rounded-xl border border-slate-200 object-cover sm:h-20 sm:w-20"
          />
        ) : post.hasImage ? (
          <span className="inline-flex h-16 w-16 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-400">
            <ImageIcon className="h-5 w-5" aria-hidden />
          </span>
        ) : null}
      </button>
    </Card>
  );
}
