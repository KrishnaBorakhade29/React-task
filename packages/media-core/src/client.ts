import { MediaEventEmitter } from "./emitter";
import { RequestCache } from "./cache";
import { mapPhoto, mapVideo } from "./mappers";
import {
  CuratedParams,
  MediaError,
  MediaItem,
  MediaKind,
  MediaPage,
  PexelsPhotoRaw,
  PexelsSearchResponse,
  PexelsVideoRaw,
  SearchParams,
} from "./types";

const PEXELS_BASE = "https://api.pexels.com/v1";
const PEXELS_VIDEO_BASE = "https://api.pexels.com/videos";

export interface MediaClientConfig {
  /** Pexels API key. Required — get one free at pexels.com/api. */
  apiKey: string;
  /** Override fetch, e.g. to inject a polyfill in non-browser runtimes. */
  fetchImpl?: typeof fetch;
  /** Cache TTL in ms. Defaults to 5 minutes. Pass 0 to disable caching. */
  cacheTtlMs?: number;
  /** Attach a default console listener for `download`/`view` events. Default: true. */
  logEventsByDefault?: boolean;
}

/**
 * Framework-agnostic client for the Pexels API. This is the single place
 * that knows the API key exists — wrappers and UI layers never see it.
 *
 * Portable by design: no React, no DOM globals beyond `fetch`, so this
 * class works unmodified in a CLI, a server, or any UI framework.
 */
export class MediaClient {
  private apiKey: string;
  private fetchImpl: typeof fetch;
  private events = new MediaEventEmitter();
  private photoCache: RequestCache<MediaPage>;
  private videoCache: RequestCache<MediaPage>;
  private itemCache: RequestCache<MediaItem>;
  private removeDefaultLogger?: () => void;

  constructor(config: MediaClientConfig) {
    if (!config.apiKey) {
      throw new MediaError(
        "MediaClient requires an apiKey. Get a free key at https://www.pexels.com/api/",
        "MISSING_API_KEY"
      );
    }
    this.apiKey = config.apiKey;
    this.fetchImpl = config.fetchImpl ?? fetch;

    const ttl = config.cacheTtlMs ?? 5 * 60 * 1000;
    this.photoCache = new RequestCache<MediaPage>(ttl);
    this.videoCache = new RequestCache<MediaPage>(ttl);
    this.itemCache = new RequestCache<MediaItem>(ttl);

    if (config.logEventsByDefault ?? true) {
      this.attachDefaultLogger();
    }
  }

  // ---------- Event subscription (public surface) ----------

  on: MediaEventEmitter["on"] = (event, listener) => this.events.on(event, listener);
  off: MediaEventEmitter["off"] = (event, listener) => this.events.off(event, listener);

  /** Explicitly report a download (e.g. user tapped "download" on a lightbox). */
  reportDownload(item: MediaItem, sourceQuality?: string): void {
    this.events.emit("download", { item, sourceQuality });
  }

  /** Explicitly report a view/impression (e.g. lightbox opened, reel became active). */
  reportView(item: MediaItem): void {
    this.events.emit("view", { item });
  }

  private attachDefaultLogger(): void {
    const offDownload = this.events.on("download", ({ item, sourceQuality }) => {
      console.log(`[media-core] download: ${item.id}${sourceQuality ? ` (${sourceQuality})` : ""}`);
    });
    const offView = this.events.on("view", ({ item }) => {
      console.log(`[media-core] view: ${item.id}`);
    });
    this.removeDefaultLogger = () => {
      offDownload();
      offView();
    };
  }

  /** Detach the built-in console logger if a consumer wants full control. */
  disableDefaultLogger(): void {
    this.removeDefaultLogger?.();
  }

  // ---------- Data methods ----------

  async search(params: SearchParams, kind: MediaKind = "photos"): Promise<MediaPage> {
    const cache = kind === "photos" ? this.photoCache : this.videoCache;
    const key = `search:${kind}:${JSON.stringify(params)}`;

    const page = await cache.wrap(key, async () => {
      const url = new URL(`${kind === "photos" ? PEXELS_BASE : PEXELS_VIDEO_BASE}/search`);
      url.searchParams.set("query", params.query);
      url.searchParams.set("page", String(params.page ?? 1));
      url.searchParams.set("per_page", String(params.perPage ?? 20));
      if (params.orientation) url.searchParams.set("orientation", params.orientation);

      const raw = await this.request<PexelsSearchResponse<PexelsPhotoRaw | PexelsVideoRaw>>(url.toString());
      return this.toMediaPage(raw, kind);
    });

    this.events.emit("search", { params, resultCount: page.items.length });
    return page;
  }

  async curated(params: CuratedParams = {}, kind: MediaKind = "photos"): Promise<MediaPage> {
    const cache = kind === "photos" ? this.photoCache : this.videoCache;
    const key = `curated:${kind}:${JSON.stringify(params)}`;

    return cache.wrap(key, async () => {
      const endpoint = kind === "photos" ? "curated" : "popular";
      const url = new URL(`${kind === "photos" ? PEXELS_BASE : PEXELS_VIDEO_BASE}/${endpoint}`);
      url.searchParams.set("page", String(params.page ?? 1));
      url.searchParams.set("per_page", String(params.perPage ?? 20));

      const raw = await this.request<PexelsSearchResponse<PexelsPhotoRaw | PexelsVideoRaw>>(url.toString());
      return this.toMediaPage(raw, kind);
    });
  }

  async getById(id: string, kind: MediaKind = "photos"): Promise<MediaItem> {
    const numericId = id.replace(/^(photo|video)-/, "");
    const key = `item:${kind}:${numericId}`;

    return this.itemCache.wrap(key, async () => {
      const url = `${kind === "photos" ? PEXELS_BASE : PEXELS_VIDEO_BASE}/${kind === "photos" ? "photos" : "videos"}/${numericId}`;
      if (kind === "photos") {
        const raw = await this.request<PexelsPhotoRaw>(url);
        return mapPhoto(raw);
      }
      const raw = await this.request<PexelsVideoRaw>(url);
      return mapVideo(raw);
    });
  }

  // ---------- Internals ----------

  private toMediaPage(
    raw: PexelsSearchResponse<PexelsPhotoRaw | PexelsVideoRaw>,
    kind: MediaKind
  ): MediaPage {
    const rawItems = (kind === "photos" ? raw.photos : raw.videos) ?? [];
    const items =
      kind === "photos"
        ? (rawItems as PexelsPhotoRaw[]).map(mapPhoto)
        : (rawItems as PexelsVideoRaw[]).map(mapVideo);

    return {
      items,
      page: raw.page,
      perPage: raw.per_page,
      totalResults: raw.total_results,
      hasNextPage: Boolean(raw.next_page),
    };
  }

  private async request<T>(url: string): Promise<T> {
    let response: Response;
    try {
      response = await this.fetchImpl(url, {
        headers: { Authorization: this.apiKey },
      });
    } catch (err) {
      const error = new MediaError("Network request failed", "NETWORK_ERROR");
      this.events.emit("error", { error, context: url });
      throw error;
    }

    if (!response.ok) {
      const code =
        response.status === 401 || response.status === 403
          ? "UNAUTHORIZED"
          : response.status === 429
          ? "RATE_LIMITED"
          : response.status === 404
          ? "NOT_FOUND"
          : "UNKNOWN";
      const error = new MediaError(
        `Pexels API request failed with status ${response.status}`,
        code,
        response.status
      );
      this.events.emit("error", { error, context: url });
      throw error;
    }

    return (await response.json()) as T;
  }
}
