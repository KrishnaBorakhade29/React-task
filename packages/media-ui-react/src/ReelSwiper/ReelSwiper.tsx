import React from "react";
import type { GalleryItem } from "../types";
import { useReelSwiper, UseReelSwiperOptions } from "./useReelSwiper";

export interface ReelSwiperProps<T extends GalleryItem> extends UseReelSwiperOptions<T> {
  renderItem: (item: T, index: number, isActive: boolean) => React.ReactNode;
  className?: string;
}

export function ReelSwiper<T extends GalleryItem>({
  items,
  onActiveChange,
  activeThreshold,
  renderItem,
  className,
}: ReelSwiperProps<T>) {
  const { activeIndex, getContainerProps, getItemProps } = useReelSwiper({
    items,
    onActiveChange,
    activeThreshold,
  });

  return (
    <div {...getContainerProps()} className={className}>
      {items.map((item, index) => {
        const { key, ...itemProps } = getItemProps(item, index);
        return (
          <div key={key} {...itemProps}>
            {renderItem(item, index, index === activeIndex)}
          </div>
        );
      })}
    </div>
  );
}
