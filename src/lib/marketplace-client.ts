"use client";

/**
 * Client for the FastAPI Kisan Marketplace endpoints. Mirrors the conventions
 * in `expense-client.ts`: talks to NEXT_PUBLIC_API_BASE_URL, maps snake_case
 * backend fields to camelCase, and attaches the bearer token on every call.
 */

const API_BASE =
  process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:8000";

export type ListingType = "sell_produce" | "rent_equipment" | "buy_request";
export type ListingStatus = "active" | "sold" | "closed";
export type ListingSort = "newest" | "price_asc" | "price_desc" | "nearest";

export interface FairPriceHint {
  crop: string;
  referencePricePerQtl: number;
  askedPricePerQtl: number;
  diffPct: number;
  verdict: "low" | "fair" | "high";
  source: string;
}

export interface ListingCard {
  id: string;
  listingType: ListingType;
  title: string;
  category: string;
  itemName: string;
  quantity: number | null;
  unit: string | null;
  price: number;
  priceUnit: string;
  negotiable: boolean;
  village: string | null;
  district: string | null;
  state: string | null;
  distanceKm: number | null;
  sellerName: string;
  thumbData: string | null;
  hasImage: boolean;
  status: ListingStatus;
  isExpired: boolean;
  isMine: boolean;
  views: number;
  expiresAt: string;
  createdAt: string;
  updatedAt: string;
  fairPrice: FairPriceHint | null;
}

export interface ListingDetail extends ListingCard {
  description: string | null;
  imageData: string | null;
  contactPhone: string;
}

export interface ListingPage {
  items: ListingCard[];
  total: number;
  page: number;
  pageSize: number;
  hasMore: boolean;
  viewerHasLocation: boolean;
}

export interface ListingInput {
  listingType: ListingType;
  title: string;
  category: string;
  itemName: string;
  quantity: number | null;
  unit: string | null;
  price: number;
  priceUnit: string;
  negotiable: boolean;
  contactPhone: string | null;
  description: string | null;
  imageData?: string | null;
  thumbData?: string | null;
  removeImage?: boolean;
  expiresInDays?: number;
}

export interface BrowseFilters {
  type?: ListingType;
  category?: string;
  state?: string;
  district?: string;
  search?: string;
  minPrice?: number;
  maxPrice?: number;
  nearKm?: number;
  sort?: ListingSort;
  page?: number;
  pageSize?: number;
}

export interface CountBucket {
  key: string;
  count: number;
}

export interface MarketplaceStats {
  totalActive: number;
  byType: CountBucket[];
  byCategory: CountBucket[];
  nearbyActive: number | null;
  myActive: number;
  myTotal: number;
  myViews: number;
  postsLeftToday: number;
  dailyLimit: number;
  categories: string[];
  produceCategories: string[];
  equipmentCategories: string[];
  units: string[];
  priceUnits: string[];
}

// --- Backend (snake_case) shapes -------------------------------------------

interface BackendCard {
  id: string;
  listing_type: ListingType;
  title: string;
  category: string;
  item_name: string;
  quantity: number | null;
  unit: string | null;
  price: number;
  price_unit: string;
  negotiable: boolean;
  village: string | null;
  district: string | null;
  state: string | null;
  distance_km: number | null;
  seller_name: string;
  thumb_data: string | null;
  has_image: boolean;
  status: ListingStatus;
  is_expired: boolean;
  is_mine: boolean;
  views: number;
  expires_at: string;
  created_at: string;
  updated_at: string;
  fair_price: {
    crop: string;
    reference_price_per_qtl: number;
    asked_price_per_qtl: number;
    diff_pct: number;
    verdict: FairPriceHint["verdict"];
    source: string;
  } | null;
}

interface BackendDetail extends BackendCard {
  description: string | null;
  image_data: string | null;
  contact_phone: string;
}

function mapCard(c: BackendCard): ListingCard {
  return {
    id: c.id,
    listingType: c.listing_type,
    title: c.title,
    category: c.category,
    itemName: c.item_name,
    quantity: c.quantity == null ? null : Number(c.quantity),
    unit: c.unit,
    price: Number(c.price),
    priceUnit: c.price_unit,
    negotiable: c.negotiable,
    village: c.village,
    district: c.district,
    state: c.state,
    distanceKm: c.distance_km,
    sellerName: c.seller_name,
    thumbData: c.thumb_data,
    hasImage: c.has_image,
    status: c.status,
    isExpired: c.is_expired,
    isMine: c.is_mine,
    views: c.views,
    expiresAt: c.expires_at,
    createdAt: c.created_at,
    updatedAt: c.updated_at,
    fairPrice: c.fair_price
      ? {
          crop: c.fair_price.crop,
          referencePricePerQtl: Number(c.fair_price.reference_price_per_qtl),
          askedPricePerQtl: Number(c.fair_price.asked_price_per_qtl),
          diffPct: Number(c.fair_price.diff_pct),
          verdict: c.fair_price.verdict,
          source: c.fair_price.source,
        }
      : null,
  };
}

function mapDetail(d: BackendDetail): ListingDetail {
  return {
    ...mapCard(d),
    description: d.description,
    imageData: d.image_data,
    contactPhone: d.contact_phone,
  };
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
    throw new Error(
      "Cannot reach the server. Please check your connection and try again.",
    );
  }
  if (res.status === 204) return undefined as T;
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(parseError(data));
  return data as T;
}

function toPayload(input: ListingInput) {
  return {
    listing_type: input.listingType,
    title: input.title,
    category: input.category,
    item_name: input.itemName,
    quantity: input.quantity,
    unit: input.unit,
    price: input.price,
    price_unit: input.priceUnit,
    negotiable: input.negotiable,
    contact_phone: input.contactPhone,
    description: input.description,
    image_data: input.imageData ?? null,
    thumb_data: input.thumbData ?? null,
    remove_image: input.removeImage ?? false,
    expires_in_days: input.expiresInDays ?? 30,
  };
}

/** Browse active listings with filters, sorting and pagination. */
export async function apiBrowseListings(
  token: string,
  filters: BrowseFilters = {},
): Promise<ListingPage> {
  const qs = new URLSearchParams();
  if (filters.type) qs.set("type", filters.type);
  if (filters.category) qs.set("category", filters.category);
  if (filters.state) qs.set("state", filters.state);
  if (filters.district) qs.set("district", filters.district);
  if (filters.search) qs.set("search", filters.search);
  if (filters.minPrice != null) qs.set("min_price", String(filters.minPrice));
  if (filters.maxPrice != null) qs.set("max_price", String(filters.maxPrice));
  if (filters.nearKm) qs.set("near_km", String(filters.nearKm));
  if (filters.sort) qs.set("sort", filters.sort);
  qs.set("page", String(filters.page ?? 1));
  qs.set("page_size", String(filters.pageSize ?? 12));
  const b = await request<{
    items: BackendCard[];
    total: number;
    page: number;
    page_size: number;
    has_more: boolean;
    viewer_has_location: boolean;
  }>(token, `/marketplace/listings?${qs.toString()}`);
  return {
    items: (b.items ?? []).map(mapCard),
    total: b.total,
    page: b.page,
    pageSize: b.page_size,
    hasMore: b.has_more,
    viewerHasLocation: b.viewer_has_location,
  };
}

/** Full listing with contact phone (counts a view for non-owners). */
export async function apiGetListing(
  token: string,
  id: string,
): Promise<ListingDetail> {
  return mapDetail(
    await request<BackendDetail>(token, `/marketplace/listings/${id}`),
  );
}

/** Everything the farmer has posted, including sold and expired. */
export async function apiMyListings(token: string): Promise<ListingCard[]> {
  const body = await request<BackendCard[]>(token, "/marketplace/my-listings");
  return (body ?? []).map(mapCard);
}

/** Marketplace counts and my listing views. */
export async function apiMarketplaceStats(
  token: string,
): Promise<MarketplaceStats> {
  const b = await request<{
    total_active: number;
    by_type: CountBucket[];
    by_category: CountBucket[];
    nearby_active: number | null;
    my_active: number;
    my_total: number;
    my_views: number;
    posts_left_today: number;
    daily_limit: number;
    categories: string[];
    produce_categories: string[];
    equipment_categories: string[];
    units: string[];
    price_units: string[];
  }>(token, "/marketplace/stats");
  return {
    totalActive: b.total_active,
    byType: b.by_type ?? [],
    byCategory: b.by_category ?? [],
    nearbyActive: b.nearby_active,
    myActive: b.my_active,
    myTotal: b.my_total,
    myViews: b.my_views,
    postsLeftToday: b.posts_left_today,
    dailyLimit: b.daily_limit,
    categories: b.categories ?? [],
    produceCategories: b.produce_categories ?? [],
    equipmentCategories: b.equipment_categories ?? [],
    units: b.units ?? [],
    priceUnits: b.price_units ?? [],
  };
}

/** Post a new listing. */
export async function apiCreateListing(
  token: string,
  input: ListingInput,
): Promise<ListingDetail> {
  return mapDetail(
    await request<BackendDetail>(token, "/marketplace/listings", {
      method: "POST",
      body: JSON.stringify(toPayload(input)),
    }),
  );
}

/** Edit a listing (renews expiry). */
export async function apiUpdateListing(
  token: string,
  id: string,
  input: ListingInput,
): Promise<ListingDetail> {
  return mapDetail(
    await request<BackendDetail>(token, `/marketplace/listings/${id}`, {
      method: "PUT",
      body: JSON.stringify(toPayload(input)),
    }),
  );
}

/** Mark sold, close, or re-open a listing. */
export async function apiSetListingStatus(
  token: string,
  id: string,
  status: ListingStatus,
): Promise<ListingDetail> {
  return mapDetail(
    await request<BackendDetail>(token, `/marketplace/listings/${id}/status`, {
      method: "PATCH",
      body: JSON.stringify({ status }),
    }),
  );
}

/** Permanently delete a listing. */
export async function apiDeleteListing(token: string, id: string): Promise<void> {
  await request<void>(token, `/marketplace/listings/${id}`, { method: "DELETE" });
}
