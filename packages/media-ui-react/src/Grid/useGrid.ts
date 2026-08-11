import { useEffect, useRef } from "react";
import type { GalleryItem } from "../types";

export interface UseGridOptions<T extends GalleryItem> {
  items: T[];
  hasNextPage: boolean;
  loadingMore: boolean;
  onLoadMore: () => void;
  /** Root margin passed to the IntersectionObserver watching the sentinel. */
  rootMargin?: string;
}

export interface GridItemProps {
  key: string;
  role: "gridcell";
  "data-item-id": string;
  "aria-posinset": number;
}

export interface UseGridResult<T extends GalleryItem> {
  /** Attach to the scrollable/grid container. */
  getGridProps: () => { role: "grid"; "aria-busy": boolean };
  /** Attach to each rendered item's wrapper element. */
  getItemProps: (item: T, index: number) => GridItemProps;
  /**
   * Attach this ref to an empty element placed after the last item.
   * When it scrolls into view, onLoadMore fires automatically.
   */
  sentinelRef: React.RefObject<HTMLDivElement>;
}

/**
 * Headless infinite-scroll grid. Ships zero markup and zero styles —
 * consumers render their own grid/flex layout and pass this hook's
 * prop-getters onto their own elements.
 */
export function useGrid<T extends GalleryItem>({
  items,
  hasNextPage,
  loadingMore,
  onLoadMore,
  rootMargin = "200px",
}: UseGridOptions<T>): UseGridResult<T> {
  const sentinelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const node = sentinelRef.current;
    if (!node || !hasNextPage) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting && !loadingMore) {
          onLoadMore();
        }
      },
      { rootMargin }
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [hasNextPage, loadingMore, onLoadMore, rootMargin, items.length]);

  return {
    getGridProps: () => ({ role: "grid", "aria-busy": loadingMore }),
    getItemProps: (item, index) => ({
      key: item.id,
      role: "gridcell",
      "data-item-id": item.id,
      "aria-posinset": index + 1,
    }),
    sentinelRef,
  };
}
