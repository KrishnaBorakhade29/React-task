import type {
  MediaItem,
  MediaSource,
  PexelsPhotoRaw,
  PexelsVideoRaw,
} from "./types";

export function mapPhoto(raw: PexelsPhotoRaw): MediaItem {
  const sources: MediaSource[] = [
    { quality: "tiny", url: raw.src.tiny, width: null, height: null },
    { quality: "small", url: raw.src.small, width: null, height: null },
    { quality: "medium", url: raw.src.medium, width: null, height: null },
    { quality: "large", url: raw.src.large, width: null, height: null },
    { quality: "large2x", url: raw.src.large2x, width: raw.width, height: raw.height },
    { quality: "original", url: raw.src.original, width: raw.width, height: raw.height },
  ];

  return {
    id: `photo-${raw.id}`,
    type: "photo",
    width: raw.width,
    height: raw.height,
    aspectRatio: raw.width / raw.height,
    alt: raw.alt || `Photo by ${raw.photographer}`,
    author: { id: raw.photographer_id, name: raw.photographer, url: raw.photographer_url },
    thumbnail: raw.src.small,
    sources,
    bestSource: sources[sources.length - 1],
    sourceUrl: raw.url,
  };
}

export function mapVideo(raw: PexelsVideoRaw): MediaItem {
  const sources: MediaSource[] = raw.video_files
    .slice()
    .sort((a, b) => (a.width ?? 0) - (b.width ?? 0))
    .map((f) => ({
      quality: f.quality,
      url: f.link,
      width: f.width,
      height: f.height,
    }));

  const best = sources[sources.length - 1] ?? {
    quality: "sd",
    url: raw.video_files[0]?.link ?? "",
    width: raw.width,
    height: raw.height,
  };

  return {
    id: `video-${raw.id}`,
    type: "video",
    width: raw.width,
    height: raw.height,
    aspectRatio: raw.width / raw.height,
    alt: `Video by ${raw.user.name}`,
    author: { id: raw.user.id, name: raw.user.name, url: raw.user.url },
    thumbnail: raw.image,
    sources,
    bestSource: best,
    durationSeconds: raw.duration,
    sourceUrl: raw.url,
  };
}
