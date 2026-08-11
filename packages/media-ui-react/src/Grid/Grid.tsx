import React from "react";
import type { GalleryItem } from "../types";
import { useGrid, UseGridOptions } from "./useGrid";

export interface GridProps<T extends GalleryItem> extends UseGridOptions<T> {
  /** Render function for a single item — you own all markup and CSS. */
  renderItem: (item: T, index: number) => React.ReactNode;
  /** Optional: shown in place of the sentinel while the next page loads. */
  renderLoadingMore?: () => React.ReactNode;
  className?: string;
}

/**
 * Convenience wrapper around useGrid for consumers who don't need full
 * control over the container element. Still 100% unstyled — className is
 * the only styling hook, and there is no default CSS shipped anywhere.
 */
export function Grid<T extends GalleryItem>({
  items,
  hasNextPage,
  loadingMore,
  onLoadMore,
  rootMargin,
  renderItem,
  renderLoadingMore,
  className,
}: GridProps<T>) {
  const { getGridProps, getItemProps, sentinelRef } = useGrid({
    items,
    hasNextPage,
    loadingMore,
    onLoadMore,
    rootMargin,
  });

  return (
    <div {...getGridProps()} className={className}>
      {items.map((item, index) => {
        const { key, ...itemProps } = getItemProps(item, index);
        return (
          <div key={key} {...itemProps}>
            {renderItem(item, index)}
          </div>
        );
      })}
      {hasNextPage && <div ref={sentinelRef} data-testid="grid-sentinel" />}
      {loadingMore && renderLoadingMore?.()}
    </div>
  );
}
