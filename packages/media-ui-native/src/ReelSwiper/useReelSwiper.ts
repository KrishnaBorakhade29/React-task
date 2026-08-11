import { useCallback, useRef, useState } from "react";
import type { GalleryItem } from "../types";

export interface UseReelSwiperOptions<T extends GalleryItem> {
  items: T[];
  onActiveChange?: (item: T, index: number) => void;
  /** Matches FlatList's viewAreaCoveragePercentThreshold semantics (0-100). Default 60. */
  activeThresholdPercent?: number;
}

export interface UseReelSwiperResult<T extends GalleryItem> {
  activeIndex: number;
  /** Spread onto a <FlatList pagingEnabled {...getListProps()} /> */
  getListProps: () => {
    data: T[];
    keyExtractor: (item: T) => string;
    pagingEnabled: true;
    viewabilityConfigCallbackPairs: React.MutableRefObject<any>;
  };
}

/**
 * RN equivalent of media-ui-react's useReelSwiper. IntersectionObserver
 * doesn't exist on native — FlatList's built-in viewability tracking is
 * the direct platform equivalent, so this hook wraps that instead of
 * reimplementing intersection math.
 */
export function useReelSwiper<T extends GalleryItem>({
  items,
  onActiveChange,
  activeThresholdPercent = 60,
}: UseReelSwiperOptions<T>): UseReelSwiperResult<T> {
  const [activeIndex, setActiveIndex] = useState(0);

  const viewabilityConfigCallbackPairs = useRef([
    {
      viewabilityConfig: { itemVisiblePercentThreshold: activeThresholdPercent },
      onViewableItemsChanged: ({ viewableItems }: any) => {
        const first = viewableItems?.[0];
        if (first && typeof first.index === "number" && first.index !== activeIndex) {
          setActiveIndex(first.index);
          onActiveChange?.(items[first.index], first.index);
        }
      },
    },
  ]);

  const getListProps = useCallback(
    () => ({
      data: items,
      keyExtractor: (item: T) => item.id,
      pagingEnabled: true as const,
      viewabilityConfigCallbackPairs,
    }),
    [items]
  );

  return { activeIndex, getListProps };
}
