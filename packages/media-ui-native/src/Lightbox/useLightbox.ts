import { useCallback, useEffect, useState } from "react";
import type { GalleryItem } from "../types";

export interface UseLightboxOptions<T extends GalleryItem> {
  items: T[];
  onView?: (item: T) => void;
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
  /** Spread onto a <Modal {...getModalProps()}> — RN handles the hardware back button via onRequestClose. */
  getModalProps: () => { visible: boolean; onRequestClose: () => void; animationType: "fade" };
}

/**
 * RN equivalent of media-ui-react's useLightbox. Same state machine;
 * the platform-specific part is `onRequestClose`, which RN's Modal uses
 * to handle the Android hardware back button — there's no keyboard/focus
 * trap concern on native the way there is on web.
 */
export function useLightbox<T extends GalleryItem>({
  items,
  onView,
  loop = true,
}: UseLightboxOptions<T>): UseLightboxResult<T> {
  const [isOpen, setIsOpen] = useState(false);
  const [currentIndex, setCurrentIndex] = useState(0);
  const currentItem = isOpen ? items[currentIndex] ?? null : null;

  useEffect(() => {
    if (isOpen && currentItem) onView?.(currentItem);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, currentIndex]);

  const open = useCallback((index: number) => {
    setCurrentIndex(index);
    setIsOpen(true);
  }, []);
  const close = useCallback(() => setIsOpen(false), []);
  const next = useCallback(() => {
    setCurrentIndex((i) => (i + 1 < items.length ? i + 1 : loop ? 0 : i));
  }, [items.length, loop]);
  const prev = useCallback(() => {
    setCurrentIndex((i) => (i - 1 >= 0 ? i - 1 : loop ? items.length - 1 : i));
  }, [items.length, loop]);

  return {
    isOpen,
    currentIndex,
    currentItem,
    open,
    close,
    next,
    prev,
    getModalProps: () => ({ visible: isOpen, onRequestClose: close, animationType: "fade" }),
  };
}
