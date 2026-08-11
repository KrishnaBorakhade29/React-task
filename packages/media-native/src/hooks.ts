import { useCallback, useEffect, useRef, useState } from "react";
import type {
  MediaError,
  MediaEventMap,
  MediaEventName,
  MediaItem,
  MediaKind,
  MediaPage,
  SearchParams,
} from "media-core";
import { useMediaClient } from "./provider";

export interface UseMediaFeedResult {
  items: MediaItem[];
  loading: boolean;
  loadingMore: boolean;
  error: MediaError | null;
  hasNextPage: boolean;
  loadMore: () => void;
  refetch: () => void;
}

function useMediaPager(
  fetchPage: (page: number) => Promise<MediaPage>,
  deps: React.DependencyList
): UseMediaFeedResult {
  const [items, setItems] = useState<MediaItem[]>([]);
  const [page, setPage] = useState(1);
  const [hasNextPage, setHasNextPage] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<MediaError | null>(null);
  const requestId = useRef(0);

  const runFetch = useCallback(
    async (targetPage: number, mode: "replace" | "append") => {
      const id = ++requestId.current;
      mode === "replace" ? setLoading(true) : setLoadingMore(true);
      setError(null);
      try {
        const result = await fetchPage(targetPage);
        if (id !== requestId.current) return;
        setItems((prev) => (mode === "replace" ? result.items : [...prev, ...result.items]));
        setHasNextPage(result.hasNextPage);
        setPage(result.page);
      } catch (err) {
        if (id !== requestId.current) return;
        setError(err as MediaError);
      } finally {
        if (id !== requestId.current) return;
        mode === "replace" ? setLoading(false) : setLoadingMore(false);
      }
    },
    [fetchPage]
  );

  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => {
    setPage(1);
    runFetch(1, "replace");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  const loadMore = useCallback(() => {
    if (loading || loadingMore || !hasNextPage) return;
    runFetch(page + 1, "append");
  }, [loading, loadingMore, hasNextPage, page, runFetch]);

  const refetch = useCallback(() => runFetch(1, "replace"), [runFetch]);

  return { items, loading, loadingMore, error, hasNextPage, loadMore, refetch };
}

/**
 * Same debounced-search contract as media-react's useMediaSearch. Kept as
 * a straight port rather than a shared import — see the note in provider.tsx.
 */
export function useMediaSearch(
  params: SearchParams,
  kind: MediaKind = "photos",
  debounceMs = 400
): UseMediaFeedResult {
  const client = useMediaClient();
  const [debouncedQuery, setDebouncedQuery] = useState(params.query);

  useEffect(() => {
    const handle = setTimeout(() => setDebouncedQuery(params.query), debounceMs);
    return () => clearTimeout(handle);
  }, [params.query, debounceMs]);

  const fetchPage = useCallback(
    (page: number) => {
      if (!debouncedQuery.trim()) {
        return Promise.resolve({ items: [], page: 1, perPage: 0, totalResults: 0, hasNextPage: false });
      }
      return client.search({ ...params, query: debouncedQuery, page }, kind);
    },
    [client, debouncedQuery, params.perPage, params.orientation, kind]
  );

  return useMediaPager(fetchPage, [debouncedQuery, kind, params.perPage, params.orientation]);
}

export function useCuratedFeed(kind: MediaKind = "photos", perPage = 20): UseMediaFeedResult {
  const client = useMediaClient();
  const fetchPage = useCallback(
    (page: number) => client.curated({ page, perPage }, kind),
    [client, perPage, kind]
  );
  return useMediaPager(fetchPage, [kind, perPage]);
}

export interface UseMediaItemResult {
  item: MediaItem | null;
  loading: boolean;
  error: MediaError | null;
}

export function useMediaItem(id: string | null, kind: MediaKind = "photos"): UseMediaItemResult {
  const client = useMediaClient();
  const [item, setItem] = useState<MediaItem | null>(null);
  const [loading, setLoading] = useState(Boolean(id));
  const [error, setError] = useState<MediaError | null>(null);

  useEffect(() => {
    if (!id) {
      setItem(null);
      setLoading(false);
      return;
    }
    let cancelled = false;
    setLoading(true);
    setError(null);
    client
      .getById(id, kind)
      .then((result) => !cancelled && setItem(result))
      .catch((err) => !cancelled && setError(err as MediaError))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [client, id, kind]);

  return { item, loading, error };
}

export function useMediaEvent<E extends MediaEventName>(
  event: E,
  handler: (payload: MediaEventMap[E]) => void
): void {
  const client = useMediaClient();
  const handlerRef = useRef(handler);
  handlerRef.current = handler;

  useEffect(() => {
    return client.on(event, (payload) => handlerRef.current(payload));
  }, [client, event]);
}

export function useMediaActivity() {
  const client = useMediaClient();
  const reportView = useCallback((item: MediaItem) => client.reportView(item), [client]);
  const reportDownload = useCallback(
    (item: MediaItem, quality?: string) => client.reportDownload(item, quality),
    [client]
  );
  return { reportView, reportDownload };
}
