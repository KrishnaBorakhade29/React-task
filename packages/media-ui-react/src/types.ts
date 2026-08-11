/**
 * The only thing every headless component needs to know about a data item:
 * a stable string id for keys/refs/active-item tracking. Everything else
 * about the item is opaque to this package — consumers render their own
 * markup for it via children/render-props.
 *
 * This is intentionally NOT media-core's MediaItem. media-ui-react must
 * work for any gallery of "things with an id", Pexels or otherwise.
 */
export interface GalleryItem {
  id: string;
}
