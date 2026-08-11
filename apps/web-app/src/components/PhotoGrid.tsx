import React, { useRef } from "react";
import { useCuratedFeed, useMediaSearch, useMediaActivity, MediaItem } from "media-react";
import { Grid, Lightbox, LightboxHandle } from "media-ui-react";

export interface PhotoGridProps {
  query: string;
}

/**
 * This component is the "app" layer: the only place that imports both
 * media-react (data/auth/events) and media-ui-react (headless display),
 * and wires one to the other. Neither library knows the other exists.
 */
export function PhotoGrid({ query }: PhotoGridProps) {
  const curated = useCuratedFeed("photos");
  const searched = useMediaSearch({ query }, "photos");
  const feed = query.trim() ? searched : curated;

  const { reportView, reportDownload } = useMediaActivity();
  const lightboxRef = useRef<LightboxHandle>(null);

  if (feed.loading) return <p className="status">Loading photos…</p>;
  if (feed.error) return <p className="status status--error">Couldn't load photos: {feed.error.message}</p>;
  if (feed.items.length === 0) return <p className="status">No photos found.</p>;

  return (
    <>
      <Grid<MediaItem>
        className="grid"
        items={feed.items}
        hasNextPage={feed.hasNextPage}
        loadingMore={feed.loadingMore}
        onLoadMore={feed.loadMore}
        renderItem={(item, index) => (
          <button
            className="grid-item"
            onClick={() => lightboxRef.current?.open(index)}
            aria-label={item.alt}
          >
            <img src={item.thumbnail} alt={item.alt} loading="lazy" />
          </button>
        )}
        renderLoadingMore={() => <p className="status">Loading more…</p>}
      />

      <Lightbox<MediaItem>
        ref={lightboxRef}
        items={feed.items}
        onView={(item) => reportView(item)}
        renderContent={(item, controls) => (
          <figure className="lightbox-figure">
            <img src={item.bestSource.url} alt={item.alt} />
            <figcaption>
              Photo by {item.author.name}
              <button
                className="download-btn"
                onClick={() => reportDownload(item, item.bestSource.quality)}
              >
                Download
              </button>
            </figcaption>
            <div className="lightbox-nav">
              <button onClick={controls.prev} aria-label="Previous">‹</button>
              <button onClick={controls.next} aria-label="Next">›</button>
            </div>
          </figure>
        )}
      />
    </>
  );
}
