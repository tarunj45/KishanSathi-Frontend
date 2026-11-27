"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  Loader2,
  MapPin,
  MessageSquarePlus,
  Search,
  User,
  Users,
  X,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { buttonStyles } from "@/components/ui/button";
import {
  categoryLabels,
  communityStrings,
} from "@/components/community/community-strings";
import { PostCard } from "@/components/community/post-card";
import { PostComposer } from "@/components/community/post-composer";
import { PostDetail } from "@/components/community/post-detail";
import { TrendingPanel } from "@/components/community/trending-panel";
import {
  apiCommunityStats,
  apiListPosts,
  apiTrending,
  apiVote,
  FORUM_CATEGORIES,
  type ForumCategory,
  type ForumPostDetail,
  type ForumPostSummary,
  type ForumSort,
  type ForumStats,
  type ForumTrending,
} from "@/lib/community-client";
import { getToken } from "@/lib/use-auth";
import { useFarmProfile } from "@/lib/use-farm-profile";
import { useLanguage } from "@/lib/use-language";
import { cn } from "@/lib/utils";

const PAGE_SIZE = 15;

/**
 * Farmer community Q&A screen. Feed (category chips, search, sort tabs, Near
 * me / My questions toggles, paginated cards), the ask-a-question composer,
 * a post detail view, and the trending sidebar. `?post=<id>` deep-links to a
 * question (used by community notifications).
 */
export function CommunityHub() {
  const { lang } = useLanguage();
  const t = communityStrings[lang];
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const selectedId = searchParams.get("post");
  const { profile } = useFarmProfile();

  const [category, setCategory] = useState<ForumCategory | null>(null);
  const [crop, setCrop] = useState<string | null>(null);
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState<ForumSort>("new");
  const [nearMe, setNearMe] = useState(false);
  const [mine, setMine] = useState(false);

  const [items, setItems] = useState<ForumPostSummary[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [nearMeScope, setNearMeScope] = useState<"district" | "state" | null>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "error" | "signed-out">("loading");
  const [loadingMore, setLoadingMore] = useState(false);
  const [votingId, setVotingId] = useState<string | null>(null);
  const [feedError, setFeedError] = useState<string | null>(null);

  const [trending, setTrending] = useState<ForumTrending | null>(null);
  const [stats, setStats] = useState<ForumStats | null>(null);
  const [sideLoading, setSideLoading] = useState(true);

  const [composerOpen, setComposerOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  // Debounce the search box so we don't query on every keystroke.
  useEffect(() => {
    const handle = window.setTimeout(() => setSearch(searchInput.trim()), 350);
    return () => window.clearTimeout(handle);
  }, [searchInput]);

  const requestId = useRef(0);

  const loadFeed = useCallback(
    async (nextPage: number) => {
      const token = getToken();
      if (!token) {
        setStatus("signed-out");
        return;
      }
      const id = ++requestId.current;
      if (nextPage === 1) setStatus("loading");
      else setLoadingMore(true);
      try {
        const res = await apiListPosts(token, {
          category,
          crop,
          search: search || null,
          sort,
          nearMe,
          mine,
          page: nextPage,
          pageSize: PAGE_SIZE,
        });
        if (id !== requestId.current) return; // a newer filter won
        setItems((prev) => (nextPage === 1 ? res.items : [...prev, ...res.items]));
        setTotal(res.total);
        setPage(res.page);
        setHasMore(res.hasMore);
        setNearMeScope(res.nearMeScope);
        setStatus("ready");
      } catch {
        if (id !== requestId.current) return;
        if (nextPage === 1) setStatus("error");
      } finally {
        if (id === requestId.current) setLoadingMore(false);
      }
    },
    [category, crop, search, sort, nearMe, mine],
  );

  useEffect(() => {
    void loadFeed(1);
  }, [loadFeed]);

  const loadSidebar = useCallback(async () => {
    const token = getToken();
    if (!token) {
      setSideLoading(false);
      return;
    }
    setSideLoading(true);
    const [tr, st] = await Promise.allSettled([apiTrending(token), apiCommunityStats(token)]);
    if (tr.status === "fulfilled") setTrending(tr.value);
    if (st.status === "fulfilled") setStats(st.value);
    setSideLoading(false);
  }, []);

  useEffect(() => {
    void loadSidebar();
  }, [loadSidebar]);

  const openPost = useCallback(
    (id: string) => {
      router.push(`${pathname}?post=${id}`, { scroll: false });
      window.scrollTo({ top: 0, behavior: "smooth" });
    },
    [pathname, router],
  );

  const closePost = useCallback(() => {
    router.push(pathname, { scroll: false });
  }, [pathname, router]);

  /** Mirror detail changes (votes, answers, solved) back onto the feed card. */
  const syncCard = useCallback((post: ForumPostDetail) => {
    setItems((prev) =>
      prev.map((item) =>
        item.id === post.id
          ? {
              ...item,
              upvotes: post.upvotes,
              myVote: post.myVote,
              replyCount: post.replyCount,
              isSolved: post.isSolved,
              hasAiAnswer: post.replies.some((r) => r.isAi),
            }
          : item,
      ),
    );
  }, []);

  const handleDeleted = useCallback(
    (postId: string) => {
      setItems((prev) => prev.filter((item) => item.id !== postId));
      setTotal((n) => Math.max(0, n - 1));
      closePost();
      void loadSidebar();
    },
    [closePost, loadSidebar],
  );

  const handleCreated = useCallback(
    (post: ForumPostDetail) => {
      setComposerOpen(false);
      void loadFeed(1);
      void loadSidebar();
      openPost(post.id);
    },
    [loadFeed, loadSidebar, openPost],
  );

  const vote = async (post: ForumPostSummary) => {
    const token = getToken();
    if (!token || post.author.isMe) return;
    setVotingId(post.id);
    setFeedError(null);
    // Optimistic toggle; reconciled with the server's count.
    setItems((prev) =>
      prev.map((item) =>
        item.id === post.id
          ? { ...item, myVote: !item.myVote, upvotes: item.upvotes + (item.myVote ? -1 : 1) }
          : item,
      ),
    );
    try {
      const res = await apiVote(token, "post", post.id);
      setItems((prev) =>
        prev.map((item) =>
          item.id === post.id ? { ...item, myVote: res.voted, upvotes: res.upvotes } : item,
        ),
      );
    } catch (err) {
      setItems((prev) =>
        prev.map((item) =>
          item.id === post.id ? { ...item, myVote: post.myVote, upvotes: post.upvotes } : item,
        ),
      );
      setFeedError(err instanceof Error && err.message ? err.message : t.actionError);
    } finally {
      setVotingId(null);
    }
  };

  const filtersActive = Boolean(category || crop || search || nearMe || mine);

  const clearFilters = () => {
    setCategory(null);
    setCrop(null);
    setSearchInput("");
    setSearch("");
    setNearMe(false);
    setMine(false);
  };

  const sortTabs: { key: ForumSort; label: string }[] = useMemo(
    () => [
      { key: "new", label: t.sortNew },
      { key: "top", label: t.sortTop },
      { key: "unanswered", label: t.sortUnanswered },
    ],
    [t],
  );

  const nearMePlace =
    nearMeScope === "district" ? profile?.district : nearMeScope === "state" ? profile?.state : null;

  const defaultCrop = profile?.primary_crops?.find(Boolean) ?? null;

  return (
    <section className="mx-auto flex max-w-6xl flex-col gap-6">
      <Card className="overflow-hidden p-6 sm:p-8">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <Badge>
              <Users className="mr-1 h-3.5 w-3.5" aria-hidden />
              {t.eyebrow}
            </Badge>
            <h1 className="mt-3 text-2xl font-bold text-slate-900 sm:text-3xl">{t.title}</h1>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600">{t.subtitle}</p>
          </div>
          {status !== "signed-out" ? (
            <button
              type="button"
              onClick={() => setComposerOpen(true)}
              className={buttonStyles("primary", "shrink-0")}
            >
              <MessageSquarePlus className="h-4 w-4" aria-hidden />
              {t.ask}
            </button>
          ) : null}
        </div>
      </Card>

      {status === "signed-out" ? (
        <Card className="p-8 text-center text-sm font-semibold text-slate-700">{t.signedOut}</Card>
      ) : (
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
          <div className="flex min-w-0 flex-col gap-4">
            {selectedId ? (
              <PostDetail
                key={selectedId}
                postId={selectedId}
                lang={lang}
                t={t}
                mounted={mounted}
                onBack={closePost}
                onChanged={syncCard}
                onDeleted={handleDeleted}
              />
            ) : (
              <>
                <Card className="flex flex-col gap-4 p-4 sm:p-5">
                  <label className="relative block">
                    <span className="sr-only">{t.searchLabel}</span>
                    <Search
                      className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                      aria-hidden
                    />
                    <input
                      type="search"
                      value={searchInput}
                      maxLength={80}
                      onChange={(e) => setSearchInput(e.target.value)}
                      placeholder={t.searchPlaceholder}
                      className="w-full rounded-2xl border border-slate-200 bg-white py-3 pl-11 pr-4 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-400 focus:outline-none focus:ring-2 focus:ring-emerald-100"
                    />
                  </label>

                  <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1 [scrollbar-width:none]">
                    <button
                      type="button"
                      onClick={() => setCategory(null)}
                      aria-pressed={category === null}
                      className={cn(
                        "shrink-0 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition",
                        category === null
                          ? "border-emerald-600 bg-emerald-600 text-white"
                          : "border-slate-200 bg-white text-slate-600 hover:border-emerald-200",
                      )}
                    >
                      {t.allCategories}
                    </button>
                    {FORUM_CATEGORIES.map((key) => (
                      <button
                        key={key}
                        type="button"
                        onClick={() => setCategory(category === key ? null : key)}
                        aria-pressed={category === key}
                        className={cn(
                          "shrink-0 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition",
                          category === key
                            ? "border-emerald-600 bg-emerald-600 text-white"
                            : "border-slate-200 bg-white text-slate-600 hover:border-emerald-200",
                        )}
                      >
                        {categoryLabels[lang][key]}
                      </button>
                    ))}
                  </div>

                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="inline-flex rounded-2xl bg-slate-100 p-1" role="tablist">
                      {sortTabs.map((tab) => (
                        <button
                          key={tab.key}
                          type="button"
                          role="tab"
                          aria-selected={sort === tab.key}
                          onClick={() => setSort(tab.key)}
                          className={cn(
                            "flex-1 rounded-xl px-3 py-1.5 text-xs font-semibold transition sm:flex-none",
                            sort === tab.key
                              ? "bg-white text-emerald-800 shadow-sm"
                              : "text-slate-500 hover:text-slate-800",
                          )}
                        >
                          {tab.label}
                        </button>
                      ))}
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => setNearMe((v) => !v)}
                        aria-pressed={nearMe}
                        className={cn(
                          "inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition",
                          nearMe
                            ? "border-emerald-600 bg-emerald-50 text-emerald-800"
                            : "border-slate-200 bg-white text-slate-600 hover:border-emerald-200",
                        )}
                      >
                        <MapPin className="h-3.5 w-3.5" aria-hidden />
                        {t.nearMe}
                      </button>
                      <button
                        type="button"
                        onClick={() => setMine((v) => !v)}
                        aria-pressed={mine}
                        className={cn(
                          "inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition",
                          mine
                            ? "border-emerald-600 bg-emerald-50 text-emerald-800"
                            : "border-slate-200 bg-white text-slate-600 hover:border-emerald-200",
                        )}
                      >
                        <User className="h-3.5 w-3.5" aria-hidden />
                        {t.mine}
                      </button>
                    </div>
                  </div>

                  {crop || filtersActive ? (
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                      {crop ? (
                        <button
                          type="button"
                          onClick={() => setCrop(null)}
                          className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 font-semibold text-emerald-800"
                        >
                          {crop}
                          <X className="h-3 w-3" aria-hidden />
                        </button>
                      ) : null}
                      {status === "ready" ? <span>{t.results(total)}</span> : null}
                      {filtersActive ? (
                        <button
                          type="button"
                          onClick={clearFilters}
                          className="font-semibold text-emerald-700 hover:underline"
                        >
                          {t.allCategories}
                        </button>
                      ) : null}
                    </div>
                  ) : null}

                  {nearMe && status === "ready" ? (
                    <p className="flex items-center gap-1.5 text-xs font-medium text-emerald-800">
                      <MapPin className="h-3.5 w-3.5" aria-hidden />
                      {nearMeScope && nearMePlace
                        ? t.nearMeScope(nearMeScope, nearMePlace)
                        : nearMeScope
                          ? null
                          : t.nearMeNoProfile}
                    </p>
                  ) : null}
                </Card>

                {feedError ? (
                  <p role="alert" className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
                    {feedError}
                  </p>
                ) : null}

                {status === "loading" ? (
                  <div className="flex flex-col gap-3" aria-busy="true" aria-label={t.loading}>
                    {[0, 1, 2].map((i) => (
                      <Card key={i} className="flex gap-4 p-5">
                        <div className="h-14 w-10 animate-pulse rounded-xl bg-slate-100" />
                        <div className="flex-1 space-y-2">
                          <div className="h-4 w-24 animate-pulse rounded bg-slate-100" />
                          <div className="h-5 w-3/4 animate-pulse rounded bg-slate-100" />
                          <div className="h-4 w-full animate-pulse rounded bg-slate-100" />
                        </div>
                      </Card>
                    ))}
                  </div>
                ) : status === "error" ? (
                  <Card className="p-8 text-center">
                    <p className="text-sm font-semibold text-slate-800">{t.loadError}</p>
                    <button
                      type="button"
                      onClick={() => void loadFeed(1)}
                      className={buttonStyles("secondary", "mt-4 px-4 py-2 text-xs")}
                    >
                      {t.retry}
                    </button>
                  </Card>
                ) : items.length === 0 ? (
                  <Card className="flex flex-col items-center px-6 py-12 text-center">
                    <span className="inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600">
                      <MessageSquarePlus className="h-6 w-6" aria-hidden />
                    </span>
                    <p className="mt-4 text-base font-bold text-slate-900">
                      {filtersActive ? t.emptyFilteredTitle : t.emptyTitle}
                    </p>
                    <p className="mt-1 max-w-sm text-sm leading-6 text-slate-600">
                      {filtersActive ? t.emptyFilteredBody : t.emptyBody}
                    </p>
                    <button
                      type="button"
                      onClick={() => setComposerOpen(true)}
                      className={buttonStyles("primary", "mt-5")}
                    >
                      {t.ask}
                    </button>
                  </Card>
                ) : (
                  <>
                    <ul className="flex flex-col gap-3">
                      {items.map((post) => (
                        <li key={post.id}>
                          <PostCard
                            post={post}
                            lang={lang}
                            t={t}
                            mounted={mounted}
                            onOpen={openPost}
                            onVote={(p) => void vote(p)}
                            voting={votingId === post.id}
                          />
                        </li>
                      ))}
                    </ul>
                    {hasMore ? (
                      <button
                        type="button"
                        onClick={() => void loadFeed(page + 1)}
                        disabled={loadingMore}
                        className={buttonStyles("secondary", "self-center")}
                      >
                        {loadingMore ? (
                          <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
                        ) : null}
                        {loadingMore ? t.loadingMore : t.loadMore}
                      </button>
                    ) : null}
                  </>
                )}
              </>
            )}
          </div>

          <TrendingPanel
            lang={lang}
            t={t}
            trending={trending}
            stats={stats}
            loading={sideLoading}
            onCategory={(c) => {
              setCategory(c);
              if (selectedId) closePost();
            }}
            onCrop={(c) => {
              setCrop(c);
              if (selectedId) closePost();
            }}
            onOpen={openPost}
          />
        </div>
      )}

      {composerOpen ? (
        <PostComposer
          lang={lang}
          t={t}
          defaultCrop={defaultCrop}
          onClose={() => setComposerOpen(false)}
          onCreated={handleCreated}
        />
      ) : null}
    </section>
  );
}
