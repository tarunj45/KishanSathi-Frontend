"use client";

import { type FormEvent, useCallback, useEffect, useState } from "react";
import {
  ArrowBigUp,
  ArrowLeft,
  CheckCircle2,
  Link2,
  Loader2,
  MessageCircle,
  Send,
  Sparkles,
  Trash2,
} from "lucide-react";

import { Card } from "@/components/ui/card";
import { buttonStyles } from "@/components/ui/button";
import {
  authorLabel,
  categoryChip,
  categoryLabels,
  type CommunityStrings,
} from "@/components/community/community-strings";
import {
  apiAcceptReply,
  apiAddReply,
  apiAskAi,
  apiDeletePost,
  apiDeleteReply,
  apiGetPost,
  apiVote,
  CommunityApiError,
  type ForumPostDetail,
  type ForumReply,
} from "@/lib/community-client";
import { formatRelativeTime } from "@/lib/notification-format";
import { getToken } from "@/lib/use-auth";
import type { Lang } from "@/lib/use-language";
import { cn } from "@/lib/utils";

interface PostDetailProps {
  postId: string;
  lang: Lang;
  t: CommunityStrings;
  mounted: boolean;
  onBack: () => void;
  /** Keep the feed card in sync (votes, reply count, solved...). */
  onChanged: (post: ForumPostDetail) => void;
  onDeleted: (postId: string) => void;
}

/**
 * Full question view: photo, details, upvote, the answer thread (accepted
 * answer pinned first, AI answer clearly labelled), the answer box, and the
 * "Ask Kisan Sathi AI" button.
 */
export function PostDetail({
  postId,
  lang,
  t,
  mounted,
  onBack,
  onChanged,
  onDeleted,
}: PostDetailProps) {
  const [post, setPost] = useState<ForumPostDetail | null>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "error" | "missing">("loading");
  const [reply, setReply] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const load = useCallback(async () => {
    const token = getToken();
    if (!token) {
      setStatus("error");
      return;
    }
    setStatus("loading");
    try {
      const data = await apiGetPost(token, postId);
      setPost(data);
      setStatus("ready");
    } catch (err) {
      setStatus(err instanceof CommunityApiError && err.status === 404 ? "missing" : "error");
    }
  }, [postId]);

  useEffect(() => {
    void load();
  }, [load]);

  const apply = (next: ForumPostDetail) => {
    setPost(next);
    onChanged(next);
  };

  /** Run an action with a busy key and a friendly error. */
  const run = async (key: string, action: (token: string) => Promise<void>) => {
    const token = getToken();
    if (!token) return;
    setBusy(key);
    setError(null);
    try {
      await action(token);
    } catch (err) {
      setError(err instanceof Error && err.message ? err.message : t.actionError);
    } finally {
      setBusy(null);
    }
  };

  const votePost = () =>
    run("vote-post", async (token) => {
      if (!post) return;
      const res = await apiVote(token, "post", post.id);
      apply({ ...post, myVote: res.voted, upvotes: res.upvotes });
    });

  const voteReply = (r: ForumReply) =>
    run(`vote-${r.id}`, async (token) => {
      if (!post) return;
      const res = await apiVote(token, "reply", r.id);
      apply({
        ...post,
        replies: post.replies.map((x) =>
          x.id === r.id ? { ...x, myVote: res.voted, upvotes: res.upvotes } : x,
        ),
      });
    });

  const submitReply = (e: FormEvent) => {
    e.preventDefault();
    if (reply.trim().length < 2) {
      setError(t.replyTooShort);
      return;
    }
    void run("reply", async (token) => {
      const next = await apiAddReply(token, postId, reply.trim());
      setReply("");
      apply(next);
    });
  };

  const askAi = () =>
    run("ai", async (token) => {
      apply(await apiAskAi(token, postId));
    });

  const accept = (r: ForumReply) =>
    run(`accept-${r.id}`, async (token) => {
      apply(await apiAcceptReply(token, postId, r.id));
    });

  const removeReply = (r: ForumReply) => {
    if (!window.confirm(t.confirmDeleteReply)) return;
    void run(`del-${r.id}`, async (token) => {
      await apiDeleteReply(token, r.id);
      apply(await apiGetPost(token, postId));
    });
  };

  const removePost = () => {
    if (!window.confirm(t.confirmDeletePost)) return;
    void run("del-post", async (token) => {
      await apiDeletePost(token, postId);
      onDeleted(postId);
    });
  };

  const copyLink = async () => {
    try {
      const url = `${window.location.origin}/community?post=${postId}`;
      await navigator.clipboard.writeText(url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard can be blocked; nothing else to do.
    }
  };

  const backButton = (
    <button
      type="button"
      onClick={onBack}
      className="inline-flex items-center gap-1.5 rounded-xl px-2 py-1 text-sm font-semibold text-emerald-700 hover:bg-emerald-50"
    >
      <ArrowLeft className="h-4 w-4" aria-hidden />
      {t.back}
    </button>
  );

  if (status === "loading") {
    return (
      <div className="flex flex-col gap-4">
        {backButton}
        <Card className="space-y-3 p-6">
          <p className="flex items-center gap-2 text-sm text-slate-500">
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
            {t.detailLoading}
          </p>
          <div className="h-6 w-2/3 animate-pulse rounded-lg bg-slate-100" />
          <div className="h-4 w-full animate-pulse rounded-lg bg-slate-100" />
          <div className="h-4 w-5/6 animate-pulse rounded-lg bg-slate-100" />
        </Card>
      </div>
    );
  }

  if (status !== "ready" || !post) {
    return (
      <div className="flex flex-col gap-4">
        {backButton}
        <Card className="p-8 text-center">
          <p className="text-sm font-semibold text-slate-800">
            {status === "missing" ? t.notFound : t.detailError}
          </p>
          {status === "error" ? (
            <button
              type="button"
              onClick={() => void load()}
              className={buttonStyles("secondary", "mt-4 px-4 py-2 text-xs")}
            >
              {t.retry}
            </button>
          ) : null}
        </Card>
      </div>
    );
  }

  const hasAi = post.replies.some((r) => r.isAi);

  return (
    <div className="flex flex-col gap-4">
      {backButton}

      <Card className="p-5 sm:p-6">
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
        </div>

        <h2 className="mt-3 text-xl font-bold leading-snug text-slate-900 sm:text-2xl">
          {post.title}
        </h2>
        <p className="mt-1 text-xs font-medium text-slate-400">
          <span className="text-slate-500">{authorLabel(post.author, t)}</span>
          {mounted ? ` · ${formatRelativeTime(post.createdAt, lang)}` : ""}
        </p>
        <p className="mt-4 whitespace-pre-line break-words text-sm leading-7 text-slate-700">
          {post.body}
        </p>
        {post.imageData ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={post.imageData}
            alt={t.photo}
            className="mt-4 max-h-[420px] w-full rounded-2xl border border-slate-200 bg-slate-50 object-contain"
          />
        ) : null}

        <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-4">
          <button
            type="button"
            onClick={() => void votePost()}
            disabled={post.author.isMe || busy === "vote-post"}
            aria-pressed={post.myVote}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-2xl border px-3.5 py-2 text-sm font-semibold transition disabled:cursor-default",
              post.myVote
                ? "border-emerald-600 bg-emerald-600 text-white"
                : "border-slate-200 bg-white text-slate-600 hover:border-emerald-300",
              post.author.isMe && "opacity-60",
            )}
          >
            <ArrowBigUp className="h-4 w-4" aria-hidden />
            {post.myVote ? t.upvoted : t.upvote} · {post.upvotes}
          </button>
          <button
            type="button"
            onClick={() => void copyLink()}
            className={buttonStyles("ghost", "px-3 py-2 text-xs")}
          >
            <Link2 className="h-4 w-4" aria-hidden />
            {copied ? t.copied : t.share}
          </button>
          {post.canDelete ? (
            <button
              type="button"
              onClick={removePost}
              disabled={busy === "del-post"}
              className={buttonStyles("ghost", "ml-auto px-3 py-2 text-xs text-rose-600 hover:bg-rose-50")}
            >
              <Trash2 className="h-4 w-4" aria-hidden />
              {t.deletePost}
            </button>
          ) : null}
        </div>
      </Card>

      {error ? (
        <p role="alert" className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </p>
      ) : null}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 className="flex items-center gap-2 text-base font-bold text-slate-900">
          <MessageCircle className="h-4 w-4 text-emerald-600" aria-hidden />
          {t.answersTitle(post.replies.length)}
        </h3>
        {hasAi ? null : (
          <button
            type="button"
            onClick={() => void askAi()}
            disabled={busy === "ai"}
            className="inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-violet-600 to-emerald-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:opacity-95 disabled:opacity-70"
          >
            {busy === "ai" ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
            ) : (
              <Sparkles className="h-4 w-4" aria-hidden />
            )}
            {busy === "ai" ? t.askingAi : t.askAi}
          </button>
        )}
      </div>

      {post.replies.length === 0 ? (
        <Card className="border-dashed p-6 text-center text-sm text-slate-500">
          {t.noAnswersBody}
        </Card>
      ) : (
        <ul className="flex flex-col gap-3">
          {post.replies.map((r) => (
            <li key={r.id}>
              <Card
                className={cn(
                  "p-4 sm:p-5",
                  r.isAccepted && "border-emerald-300 bg-emerald-50/40",
                  r.isAi && !r.isAccepted && "border-violet-200 bg-violet-50/40",
                )}
              >
                <div className="flex flex-wrap items-center gap-2">
                  {r.isAi ? (
                    <span className="inline-flex items-center gap-1 rounded-full border border-violet-200 bg-white px-2 py-0.5 text-[11px] font-bold text-violet-700">
                      <Sparkles className="h-3 w-3" aria-hidden />
                      {t.aiLabel}
                    </span>
                  ) : null}
                  {r.isAccepted ? (
                    <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-white px-2 py-0.5 text-[11px] font-bold text-emerald-700">
                      <CheckCircle2 className="h-3 w-3" aria-hidden />
                      {t.accepted}
                    </span>
                  ) : null}
                  <span className="text-xs font-semibold text-slate-600">
                    {authorLabel(r.author, t)}
                  </span>
                  {mounted ? (
                    <span className="text-xs text-slate-400">
                      {formatRelativeTime(r.createdAt, lang)}
                    </span>
                  ) : null}
                </div>
                <p className="mt-2 whitespace-pre-line break-words text-sm leading-7 text-slate-700">
                  {r.body}
                </p>
                {r.isAi ? (
                  <p className="mt-2 text-xs italic text-violet-700/80">{t.aiDisclaimer}</p>
                ) : null}
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => void voteReply(r)}
                    disabled={r.author.isMe || busy === `vote-${r.id}`}
                    aria-pressed={r.myVote}
                    aria-label={r.myVote ? t.upvoted : t.upvote}
                    className={cn(
                      "inline-flex items-center gap-1 rounded-xl border px-2.5 py-1 text-xs font-semibold transition disabled:cursor-default",
                      r.myVote
                        ? "border-emerald-600 bg-emerald-600 text-white"
                        : "border-slate-200 bg-white text-slate-600 hover:border-emerald-300",
                      r.author.isMe && "opacity-60",
                    )}
                  >
                    <ArrowBigUp className="h-3.5 w-3.5" aria-hidden />
                    {r.upvotes}
                  </button>
                  {post.canAccept ? (
                    <button
                      type="button"
                      onClick={() => void accept(r)}
                      disabled={busy === `accept-${r.id}`}
                      className={buttonStyles(
                        r.isAccepted ? "ghost" : "secondary",
                        "px-3 py-1 text-xs",
                      )}
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" aria-hidden />
                      {r.isAccepted ? t.unaccept : t.accept}
                    </button>
                  ) : null}
                  {r.canDelete ? (
                    <button
                      type="button"
                      onClick={() => removeReply(r)}
                      disabled={busy === `del-${r.id}`}
                      className={buttonStyles("ghost", "ml-auto px-2.5 py-1 text-xs text-rose-600 hover:bg-rose-50")}
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden />
                      {t.deleteReply}
                    </button>
                  ) : null}
                </div>
              </Card>
            </li>
          ))}
        </ul>
      )}

      <Card className="p-4 sm:p-5">
        <form onSubmit={submitReply} className="flex flex-col gap-3">
          <label htmlFor="ks-reply" className="text-sm font-semibold text-slate-700">
            {t.replyLabel}
          </label>
          <textarea
            id="ks-reply"
            value={reply}
            onChange={(e) => setReply(e.target.value)}
            maxLength={3000}
            rows={3}
            placeholder={t.replyPlaceholder}
            className="w-full resize-y rounded-2xl border border-slate-200 px-4 py-3 text-sm leading-6 text-slate-900 placeholder:text-slate-400 focus:border-emerald-400 focus:outline-none focus:ring-2 focus:ring-emerald-100"
          />
          <div className="flex justify-end">
            <button
              type="submit"
              disabled={busy === "reply"}
              className={buttonStyles("primary", "px-5 py-2.5")}
            >
              {busy === "reply" ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
              ) : (
                <Send className="h-4 w-4" aria-hidden />
              )}
              {busy === "reply" ? t.replying : t.reply}
            </button>
          </div>
        </form>
      </Card>
    </div>
  );
}
