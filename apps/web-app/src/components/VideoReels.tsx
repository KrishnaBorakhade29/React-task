import React, { useRef } from "react";
import { useCuratedFeed, useMediaSearch, useMediaActivity, MediaItem } from "media-react";
import { ReelSwiper } from "media-ui-react";

export interface VideoReelsProps {
  query: string;
}

export function VideoReels({ query }: VideoReelsProps) {
  const curated = useCuratedFeed("videos");
  const searched = useMediaSearch({ query }, "videos");
  const feed = query.trim() ? searched : curated;
  const { reportView } = useMediaActivity();
  const videoRefs = useRef<Map<string, HTMLVideoElement>>(new Map());

  if (feed.loading) return <p className="status">Loading videos…</p>;
  if (feed.error) return <p className="status status--error">Couldn't load videos: {feed.error.message}</p>;
  if (feed.items.length === 0) return <p className="status">No videos found.</p>;

  return (
    <ReelSwiper<MediaItem>
      className="reels"
      items={feed.items}
      onActiveChange={(item) => {
        reportView(item);
        // Play the newly-active video, pause everything else — this is
        // exactly the kind of platform-specific behavior that belongs in
        // the app, not in the headless component library.
        videoRefs.current.forEach((el, id) => {
          if (id === item.id) el.play().catch(() => {});
          else el.pause();
        });
      }}
      renderItem={(item, index, isActive) => (
        <div className="reel-item">
          <video
            ref={(el) => {
              if (el) videoRefs.current.set(item.id, el);
              else videoRefs.current.delete(item.id);
            }}
            src={item.bestSource.url}
            poster={item.thumbnail}
            loop
            muted
            playsInline
            autoPlay={isActive}
          />
          <div className="reel-caption">By {item.author.name}</div>
        </div>
      )}
    />
  );
}
