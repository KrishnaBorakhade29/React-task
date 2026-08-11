import { useCallback, useRef } from "react";
import type { GalleryItem } from "../types";

export interface UseGridOptions<T extends GalleryItem> {
  items: T[];
  hasNextPage: boolean;
  loadingMore: boolean;
  onLoadMore: () => void;
  numColumns?: number;
}

export interface UseGridResult<T extends GalleryItem> {
  /** Spread directly onto a <FlatList {...getListProps()} renderItem={...} /> */
  getListProps: () => {
    data: T[];
    keyExtractor: (item: T) => string;
    numColumns: number;
    onEndReached: () => void;
    onEndReachedThreshold: number;
  };
}

/**
 * RN equivalent of media-ui-react's useGrid. RN has no IntersectionObserver,
 * so infinite scroll here rides on FlatList's own onEndReached — this hook
 * just guards against duplicate/overlapping fetches, which FlatList doesn't
 * do for you out of the box.
 */
export function useGrid<T extends GalleryItem>({
  items,
  hasNextPage,
  loadingMore,
  onLoadMore,
  numColumns = 2,
}: UseGridOptions<T>): UseGridResult<T> {
  const firingRef = useRef(false);

  const handleEndReached = useCallback(() => {
    if (!hasNextPage || loadingMore || firingRef.current) return;
    firingRef.current = true;
    onLoadMore();
    // Reset on next tick — FlatList can call onEndReached repeatedly
    // while the list is still short/rendering.
    setTimeout(() => {
      firingRef.current = false;
    }, 0);
  }, [hasNextPage, loadingMore, onLoadMore]);

  return {
    getListProps: () => ({
      data: items,
      keyExtractor: (item: T) => item.id,
      numColumns,
      onEndReached: handleEndReached,
      onEndReachedThreshold: 0.5,
    }),
  };
}
