import { useCallback, useEffect, useRef, useState } from "react";
import type { GalleryItem } from "../types";

export interface UseLightboxOptions<T extends GalleryItem> {
  items: T[];
  /** Called whenever the "current" item changes while open — good hook for view-tracking. */
  onView?: (item: T) => void;
  /** Loop from last item back to first and vice versa. Default: true. */
  loop?: boolean;
}

export interface UseLightboxResult<T extends GalleryItem> {
  isOpen: boolean;
  currentIndex: number;
  currentItem: T | null;
  open: (index: number) => void;
  close: () => void;
  next: () => void;
  prev: () => void;
  /** Attach to the outermost overlay element. Handles Escape-to-close and focus return. */
  getOverlayProps: () => {
    role: "dialog";
    "aria-modal": true;
    onKeyDown: (e: React.KeyboardEvent) => void;
  };
  /** Attach to the close button. */
  getCloseButtonProps: () => { onClick: () => void; "aria-label": string };
  /** Attach to the ref of the element that should receive focus on open, for a11y. */
  contentRef: React.RefObject<HTMLDivElement>;
}

/**
 * Headless lightbox: manages open/closed + current index, wires up
 * Escape/ArrowLeft/ArrowRight, and moves focus into the dialog on open
 * (returning it to the trigger element on close). Ships no markup.
 */
export function useLightbox<T extends GalleryItem>({
  items,
  onView,
  loop = true,
}: UseLightboxOptions<T>): UseLightboxResult<T> {
  const [isOpen, setIsOpen] = useState(false);
  const [currentIndex, setCurrentIndex] = useState(0);
  const contentRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLElement | null>(null);

  const currentItem = isOpen ? items[currentIndex] ?? null : null;

  useEffect(() => {
    if (isOpen && currentItem) onView?.(currentItem);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, currentIndex]);

  useEffect(() => {
    if (isOpen) {
      triggerRef.current = document.activeElement as HTMLElement | null;
      // Defer so the dialog content is in the DOM before we try to focus it.
      requestAnimationFrame(() => contentRef.current?.focus());
    } else {
      triggerRef.current?.focus?.();
    }
  }, [isOpen]);

  const open = useCallback((index: number) => {
    setCurrentIndex(index);
    setIsOpen(true);
  }, []);

  const close = useCallback(() => setIsOpen(false), []);

  const next = useCallback(() => {
    setCurrentIndex((i) => {
      if (i + 1 < items.length) return i + 1;
      return loop ? 0 : i;
    });
  }, [items.length, loop]);

  const prev = useCallback(() => {
    setCurrentIndex((i) => {
      if (i - 1 >= 0) return i - 1;
      return loop ? items.length - 1 : i;
    });
  }, [items.length, loop]);

  const getOverlayProps = useCallback(
    () => ({
      role: "dialog" as const,
      "aria-modal": true as const,
      onKeyDown: (e: React.KeyboardEvent) => {
        if (e.key === "Escape") close();
        if (e.key === "ArrowRight") next();
        if (e.key === "ArrowLeft") prev();
      },
    }),
    [close, next, prev]
  );

  const getCloseButtonProps = useCallback(
    () => ({ onClick: close, "aria-label": "Close lightbox" }),
    [close]
  );

  return {
    isOpen,
    currentIndex,
    currentItem,
    open,
    close,
    next,
    prev,
    getOverlayProps,
    getCloseButtonProps,
    contentRef,
  };
}
