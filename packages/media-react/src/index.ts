export { MediaProvider, useMediaClient } from "./provider";
export {
  useMediaSearch,
  useCuratedFeed,
  useMediaItem,
  useMediaEvent,
  useMediaActivity,
} from "./hooks";
export type { UseMediaFeedResult, UseMediaItemResult } from "./hooks";

// Re-export the normalized types consumers will need to type their props —
// this is a wrapper, not a business-logic layer, but it is the intended
// public surface for React consumers, so re-exporting core's types here
// saves every app from depending on media-core directly.
export type {
  MediaItem,
  MediaSource,
  MediaAuthor,
  MediaType,
  MediaKind,
  SearchParams,
  CuratedParams,
  MediaError,
  MediaErrorCode,
} from "media-core";
