"use client";

/**
 * Client for the FastAPI farmer-community endpoints (`/community`). Mirrors
 * the conventions in `expense-client.ts`: talks to NEXT_PUBLIC_API_BASE_URL,
 * maps snake_case backend fields to camelCase, and attaches the bearer token.
 */

const API_BASE =
  process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:8000";

export type ForumCategory =
  | "crop"
  | "pest"
  | "disease"
  | "soil"
  | "market"
  | "scheme"
  | "equipment"
  | "weather"
  | "general";

export const FORUM_CATEGORIES: ForumCategory[] = [
  "crop",
  "pest",
  "disease",
  "soil",
  "market",
  "scheme",
  "equipment",
  "weather",
  "general",
];

export type ForumSort = "new" | "top" | "unanswered";

export interface ForumAuthor {
  displayName: string | null;
  district: string | null;
  isMe: boolean;
  isAi: boolean;
}

export interface ForumReply {
  id: string;
  postId: string;
  body: string;
  isAi: boolean;
  upvotes: number;
  myVote: boolean;
  isAccepted: boolean;
  author: ForumAuthor;
  canDelete: boolean;
  createdAt: string;
}

export interface ForumPostSummary {
  id: string;
  title: string;
  excerpt: string;
  category: ForumCategory;
  crop: string | null;
  language: string;
  district: string | null;
  state: string | null;
  hasImage: boolean;
  imageThumb: string | null;
  upvotes: number;
  replyCount: number;
  isSolved: boolean;
  hasAiAnswer: boolean;
  myVote: boolean;
  author: ForumAuthor;
  createdAt: string;
  updatedAt: string;
}

export interface ForumPostDetail extends ForumPostSummary {
  body: string;
  imageData: string | null;
  acceptedReplyId: string | null;
  canDelete: boolean;
  canAccept: boolean;
  replies: ForumReply[];
}

export interface ForumPostList {
  items: ForumPostSummary[];
  total: number;
  page: number;
  pageSize: number;
  hasMore: boolean;
  nearMeScope: "district" | "state" | null;
}

export interface CountItem {
  key: string;
  count: number;
}

export interface ForumTrending {
  windowDays: number;
  topCategories: CountItem[];
  topCrops: CountItem[];
  hotQuestions: ForumPostSummary[];
}

export interface ForumStats {
  totalPosts: number;
  totalReplies: number;
  solvedPosts: number;
  solvedPct: number;
  members: number;
  postsThisWeek: number;
  myPosts: number;
  myReplies: number;
  myUpvotesReceived: number;
}

export interface NewPostInput {
  title: string;
  body: string;
  category: ForumCategory;
  crop?: string | null;
  language: "en" | "hi";
  imageData?: string | null;
  imageThumb?: string | null;
}

export interface ListPostsOptions {
  category?: ForumCategory | null;
  crop?: string | null;
  search?: string | null;
  mine?: boolean;
  nearMe?: boolean;
  sort?: ForumSort;
  page?: number;
  pageSize?: number;
}

// --- Backend (snake_case) shapes -------------------------------------------

interface BackendAuthor {
  display_name: string | null;
  district: string | null;
  is_me: boolean;
  is_ai: boolean;
}

interface BackendReply {
  id: string;
  post_id: string;
  body: string;
  is_ai: boolean;
  upvotes: number;
  my_vote: boolean;
  is_accepted: boolean;
  author: BackendAuthor;
  can_delete: boolean;
  created_at: string;
}

interface BackendSummary {
  id: string;
  title: string;
  excerpt: string;
  category: ForumCategory;
  crop: string | null;
  language: string;
  district: string | null;
  state: string | null;
  has_image: boolean;
  image_thumb: string | null;
  upvotes: number;
  reply_count: number;
  is_solved: boolean;
  has_ai_answer: boolean;
  my_vote: boolean;
  author: BackendAuthor;
  created_at: string;
  updated_at: string;
}

interface BackendDetail extends BackendSummary {
  body: string;
  image_data: string | null;
  accepted_reply_id: string | null;
  can_delete: boolean;
  can_accept: boolean;
  replies: BackendReply[];
}

function mapAuthor(a: BackendAuthor): ForumAuthor {
  return {
    displayName: a.display_name,
    district: a.district,
    isMe: Boolean(a.is_me),
    isAi: Boolean(a.is_ai),
  };
}

function mapReply(r: BackendReply): ForumReply {
  return {
    id: r.id,
    postId: r.post_id,
    body: r.body,
    isAi: r.is_ai,
    upvotes: r.upvotes,
    myVote: r.my_vote,
    isAccepted: r.is_accepted,
    author: mapAuthor(r.author),
    canDelete: r.can_delete,
    createdAt: r.created_at,
  };
}

function mapSummary(p: BackendSummary): ForumPostSummary {
  return {
    id: p.id,
    title: p.title,
    excerpt: p.excerpt,
    category: p.category,
    crop: p.crop,
    language: p.language,
    district: p.district,
    state: p.state,
    hasImage: p.has_image,
    imageThumb: p.image_thumb,
    upvotes: p.upvotes,
    replyCount: p.reply_count,
    isSolved: p.is_solved,
    hasAiAnswer: p.has_ai_answer,
    myVote: p.my_vote,
    author: mapAuthor(p.author),
    createdAt: p.created_at,
    updatedAt: p.updated_at,
  };
}

function mapDetail(p: BackendDetail): ForumPostDetail {
  return {
    ...mapSummary(p),
    body: p.body,
    imageData: p.image_data,
    acceptedReplyId: p.accepted_reply_id,
    canDelete: p.can_delete,
    canAccept: p.can_accept,
    replies: (p.replies ?? []).map(mapReply),
  };
}

/** Error carrying the HTTP status, so the UI can tell 404 / 429 apart. */
export class CommunityApiError extends Error {
  constructor(
    message: string,
    public status: number,
  ) {
    super(message);
  }
}

function parseError(data: unknown): string {
  const detail = (data as { detail?: unknown }).detail;
  if (typeof detail === "string") return detail;
  if (Array.isArray(detail) && detail[0]?.msg) {
    return String(detail[0].msg).replace(/^Value error, /, "");
  }
  return "Something went wrong. Please try again.";
}

async function request<T>(
  token: string,
  path: string,
  init: RequestInit = {},
): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${API_BASE}${path}`, {
      ...init,
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
        ...init.headers,
      },
    });
  } catch {
    throw new CommunityApiError(
      "Cannot reach the server. Please check your connection and try again.",
      0,
    );
  }
  if (res.status === 204) return undefined as T;
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new CommunityApiError(parseError(data), res.status);
  return data as T;
}

export async function apiListPosts(
  token: string,
  opts: ListPostsOptions = {},
): Promise<ForumPostList> {
  const qs = new URLSearchParams();
  if (opts.category) qs.set("category", opts.category);
  if (opts.crop) qs.set("crop", opts.crop);
  if (opts.search) qs.set("search", opts.search);
  if (opts.mine) qs.set("mine", "true");
  if (opts.nearMe) qs.set("near_me", "true");
  qs.set("sort", opts.sort ?? "new");
  qs.set("page", String(opts.page ?? 1));
  qs.set("page_size", String(opts.pageSize ?? 15));
  const body = await request<{
    items: BackendSummary[];
    total: number;
    page: number;
    page_size: number;
    has_more: boolean;
    near_me_scope: "district" | "state" | null;
  }>(token, `/community/posts?${qs.toString()}`, { method: "GET" });
  return {
    items: (body.items ?? []).map(mapSummary),
    total: body.total ?? 0,
    page: body.page ?? 1,
    pageSize: body.page_size ?? 15,
    hasMore: Boolean(body.has_more),
    nearMeScope: body.near_me_scope ?? null,
  };
}

export async function apiGetPost(token: string, id: string): Promise<ForumPostDetail> {
  return mapDetail(await request<BackendDetail>(token, `/community/posts/${id}`));
}

export async function apiCreatePost(
  token: string,
  input: NewPostInput,
): Promise<ForumPostDetail> {
  const body = await request<BackendDetail>(token, "/community/posts", {
    method: "POST",
    body: JSON.stringify({
      title: input.title,
      body: input.body,
      category: input.category,
      crop: input.crop || null,
      language: input.language,
      image_data: input.imageData || null,
      image_thumb: input.imageThumb || null,
    }),
  });
  return mapDetail(body);
}

export async function apiDeletePost(token: string, id: string): Promise<void> {
  await request<void>(token, `/community/posts/${id}`, { method: "DELETE" });
}

export async function apiAddReply(
  token: string,
  postId: string,
  body: string,
): Promise<ForumPostDetail> {
  return mapDetail(
    await request<BackendDetail>(token, `/community/posts/${postId}/replies`, {
      method: "POST",
      body: JSON.stringify({ body }),
    }),
  );
}

export async function apiDeleteReply(token: string, replyId: string): Promise<void> {
  await request<void>(token, `/community/replies/${replyId}`, { method: "DELETE" });
}

export async function apiVote(
  token: string,
  targetType: "post" | "reply",
  targetId: string,
): Promise<{ voted: boolean; upvotes: number }> {
  const body = await request<{ voted: boolean; upvotes: number }>(
    token,
    "/community/vote",
    {
      method: "POST",
      body: JSON.stringify({ target_type: targetType, target_id: targetId }),
    },
  );
  return { voted: body.voted, upvotes: body.upvotes };
}

export async function apiAcceptReply(
  token: string,
  postId: string,
  replyId: string,
): Promise<ForumPostDetail> {
  return mapDetail(
    await request<BackendDetail>(token, `/community/posts/${postId}/accept/${replyId}`, {
      method: "POST",
    }),
  );
}

export async function apiAskAi(token: string, postId: string): Promise<ForumPostDetail> {
  return mapDetail(
    await request<BackendDetail>(token, `/community/posts/${postId}/ai-answer`, {
      method: "POST",
    }),
  );
}

export async function apiTrending(token: string): Promise<ForumTrending> {
  const body = await request<{
    window_days: number;
    top_categories: CountItem[];
    top_crops: CountItem[];
    hot_questions: BackendSummary[];
  }>(token, "/community/trending");
  return {
    windowDays: body.window_days,
    topCategories: body.top_categories ?? [],
    topCrops: body.top_crops ?? [],
    hotQuestions: (body.hot_questions ?? []).map(mapSummary),
  };
}

export async function apiCommunityStats(token: string): Promise<ForumStats> {
  const s = await request<{
    total_posts: number;
    total_replies: number;
    solved_posts: number;
    solved_pct: number;
    members: number;
    posts_this_week: number;
    my_posts: number;
    my_replies: number;
    my_upvotes_received: number;
  }>(token, "/community/stats");
  return {
    totalPosts: s.total_posts,
    totalReplies: s.total_replies,
    solvedPosts: s.solved_posts,
    solvedPct: s.solved_pct,
    members: s.members,
    postsThisWeek: s.posts_this_week,
    myPosts: s.my_posts,
    myReplies: s.my_replies,
    myUpvotesReceived: s.my_upvotes_received,
  };
}
