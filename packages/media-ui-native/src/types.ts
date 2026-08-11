/**
 * Same minimal contract as media-ui-react's GalleryItem. Duplicated
 * rather than imported — this package must not depend on the web
 * component library, only on an id-bearing item shape.
 */
export interface GalleryItem {
  id: string;
}
