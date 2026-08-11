import { useCallback, useEffect, useRef, useState } from "react";
import type { GalleryItem } from "../types";

export interface UseReelSwiperOptions<T extends GalleryItem> {
  items: T[];
  /** Fires whenever the "active" (most-in-view) item changes — e.g. to trigger autoplay/view events. */
  onActiveChange?: (item: T, index: number) => void;
  /** Fraction of an item that must be visible to count as "active". Default 0.6. */
  activeThreshold?: number;
}

export interface UseReelSwiperResult<T extends GalleryItem> {
  activeIndex: number;
  /** Attach to the scroll container (must be a fixed-height, overflow-y: scroll element). */
  getContainerProps: () => {
    ref: React.RefObject<HTMLDivElement>;
    style: React.CSSProperties;
  };
  /** Attach to each item wrapper — registers it for active-item observation and applies snap alignment. */
  getItemProps: (item: T, index: number) => {
    key: string;
    ref: (node: HTMLElement | null) => void;
    style: React.CSSProperties;
    "data-item-id": string;
    "aria-current": boolean;
  };
  scrollToIndex: (index: number) => void;
}

/**
 * Headless vertical "reels"-style pager: CSS scroll-snap for the paging
 * mechanics, IntersectionObserver for knowing which item is "active" (so
 * consumers can autoplay/pause video, fire view events, etc). No styles
 * beyond the minimum snap/height rules required for the mechanic to work —
 * everything visual (backgrounds, overlays, controls) is the consumer's.
 */
export function useReelSwiper<T extends GalleryItem>({
  items,
  onActiveChange,
  activeThreshold = 0.6,
}: UseReelSwiperOptions<T>): UseReelSwiperResult<T> {
  const containerRef = useRef<HTMLDivElement>(null);
  const itemNodes = useRef<Map<number, HTMLElement>>(new Map());
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    const root = containerRef.current;
    if (!root) return;

    const observer = new IntersectionObserver(
      (entries) => {
        // Pick the entry with the greatest visible ratio above threshold —
        // avoids flicker when two items are both partially visible mid-swipe.
        let best: { index: number; ratio: number } | null = null;
        entries.forEach((entry) => {
          const indexAttr = (entry.target as HTMLElement).dataset.reelIndex;
          if (indexAttr === undefined) return;
          const index = Number(indexAttr);
          if (entry.intersectionRatio >= activeThreshold) {
            if (!best || entry.intersectionRatio > best.ratio) {
              best = { index, ratio: entry.intersectionRatio };
            }
          }
        });
        if (best) {
          setActiveIndex((prev) => {
            if (prev === best!.index) return prev;
            onActiveChange?.(items[best!.index], best!.index);
            return best!.index;
          });
        }
      },
      { root, threshold: [0, activeThreshold, 1] }
    );

    itemNodes.current.forEach((node) => observer.observe(node));
    return () => observer.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [items.length, activeThreshold]);

  const registerItem = useCallback((index: number) => (node: HTMLElement | null) => {
    if (node) {
      node.dataset.reelIndex = String(index);
      itemNodes.current.set(index, node);
    } else {
      itemNodes.current.delete(index);
    }
  }, []);

  const scrollToIndex = useCallback((index: number) => {
    const node = itemNodes.current.get(index);
    node?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, []);

  return {
    activeIndex,
    getContainerProps: () => ({
      ref: containerRef,
      style: {
        overflowY: "scroll",
        scrollSnapType: "y mandatory",
        height: "100%",
      },
    }),
    getItemProps: (item, index) => ({
      key: item.id,
      ref: registerItem(index),
      style: { scrollSnapAlign: "start", height: "100%" },
      "data-item-id": item.id,
      "aria-current": index === activeIndex,
    }),
    scrollToIndex,
  };
}
