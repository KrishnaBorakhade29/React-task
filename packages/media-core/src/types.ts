/**
 * Wire types for the Pexels API, plus the normalized shapes media-core
 * exposes to consumers. Keeping "raw Pexels" and "normalized" separate
 * means a future data source swap only touches the mapping functions,
 * not every consumer of the SDK.
 */

// ---------- Raw Pexels wire shapes ----------

export interface PexelsPhotoSrc {
  original: string;
  large2x: string;
  large: string;
  medium: string;
  small: string;
  portrait: string;
  landscape: string;
  tiny: string;
}

export interface PexelsPhotoRaw {
  id: number;
  width: number;
  height: number;
  url: string;
  photographer: string;
  photographer_url: string;
  photographer_id: number;
  avg_color: string | null;
  src: PexelsPhotoSrc;
  liked: boolean;
  alt: string;
}

export interface PexelsVideoFile {
  id: number;
  quality: "hd" | "sd" | "hls" | string;
  file_type: string;
  width: number | null;
  height: number | null;
  link: string;
}

export interface PexelsVideoPicture {
  id: number;
  nr: number;
  picture: string;
}

export interface PexelsVideoRaw {
  id: number;
  width: number;
  height: number;
  url: string;
  image: string;
  duration: number;
  user: { id: number; name: string; url: string };
  video_files: PexelsVideoFile[];
  video_pictures: PexelsVideoPicture[];
}

export interface PexelsSearchResponse<T> {
  page: number;
  per_page: number;
  total_results: number;
  next_page?: string;
  prev_page?: string;
  photos?: T[];
  videos?: T[];
}

// ---------- Normalized shapes consumed by the rest of the SDK ----------

export type MediaType = "photo" | "video";

export interface MediaAuthor {
  id: number;
  name: string;
  url: string;
}

/** A single displayable size/quality of a media item. */
export interface MediaSource {
  quality: string;
  url: string;
  width: number | null;
  height: number | null;
}

/**
 * A single normalized media item. Photos and videos share this shape so
 * the UI layer can treat a mixed grid uniformly and only branch on
 * `type` where actually necessary (e.g. lightbox playback controls).
 */
export interface MediaItem {
  id: string;
  type: MediaType;
  width: number;
  height: number;
  aspectRatio: number;
  alt: string;
  author: MediaAuthor;
  /** Thumbnail-sized still image, always present (video posters included). */
  thumbnail: string;
  /** Ordered list of available render sources, smallest to largest. */
  sources: MediaSource[];
  /** Best-effort "largest" source, convenience accessor. */
  bestSource: MediaSource;
  /** Seconds, only present for videos. */
  durationSeconds?: number;
  /** Link back to the item's page on Pexels. */
  sourceUrl: string;
}

export interface MediaPage {
  items: MediaItem[];
  page: number;
  perPage: number;
  totalResults: number;
  hasNextPage: boolean;
}

export interface SearchParams {
  query: string;
  page?: number;
  perPage?: number;
  orientation?: "landscape" | "portrait" | "square";
}

export interface CuratedParams {
  page?: number;
  perPage?: number;
}

export type MediaKind = "photos" | "videos";

// ---------- Errors ----------

export type MediaErrorCode =
  | "MISSING_API_KEY"
  | "UNAUTHORIZED"
  | "RATE_LIMITED"
  | "NOT_FOUND"
  | "NETWORK_ERROR"
  | "UNKNOWN";

export class MediaError extends Error {
  code: MediaErrorCode;
  status?: number;

  constructor(message: string, code: MediaErrorCode, status?: number) {
    super(message);
    this.name = "MediaError";
    this.code = code;
    this.status = status;
  }
}

// ---------- Events ----------

export interface MediaEventMap {
  download: { item: MediaItem; sourceQuality?: string };
  view: { item: MediaItem };
  search: { params: SearchParams; resultCount: number };
  error: { error: MediaError; context: string };
}

export type MediaEventName = keyof MediaEventMap;
