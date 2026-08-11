import React, { useImperativeHandle } from "react";
import type { GalleryItem } from "../types";
import { useLightbox, UseLightboxOptions, UseLightboxResult } from "./useLightbox";

export interface LightboxHandle {
  open: (index: number) => void;
  close: () => void;
}

export interface LightboxProps<T extends GalleryItem> extends UseLightboxOptions<T> {
  renderContent: (item: T, controls: UseLightboxResult<T>) => React.ReactNode;
  className?: string;
}

/**
 * Uncontrolled convenience wrapper around useLightbox: it owns its own
 * open/closed state internally (via the hook) and exposes open()/close()
 * through a ref, so a Grid's onItemClick can call `lightboxRef.current.open(i)`
 * without lifting lightbox state into the app.
 *
 * Consumers who want full control should skip this component and call
 * useLightbox directly — that's the actual headless primitive.
 */
export const Lightbox = React.forwardRef(function Lightbox<T extends GalleryItem>(
  { items, onView, loop, renderContent, className }: LightboxProps<T>,
  ref: React.Ref<LightboxHandle>
) {
  const controls = useLightbox({ items, onView, loop });

  useImperativeHandle(ref, () => ({ open: controls.open, close: controls.close }), [
    controls.open,
    controls.close,
  ]);

  if (!controls.isOpen) return null;

  return (
    <div {...controls.getOverlayProps()} className={className}>
      <div ref={controls.contentRef} tabIndex={-1}>
        {controls.currentItem && renderContent(controls.currentItem, controls)}
      </div>
      <button {...controls.getCloseButtonProps()}>×</button>
    </div>
  );
}) as <T extends GalleryItem>(
  props: LightboxProps<T> & { ref?: React.Ref<LightboxHandle> }
) => React.ReactElement | null;
