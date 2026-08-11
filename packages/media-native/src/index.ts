export { MediaProvider, useMediaClient } from "./provider";
export {
  useMediaSearch,
  useCuratedFeed,
  useMediaItem,
  useMediaEvent,
  useMediaActivity,
} from "./hooks";
export type { UseMediaFeedResult, UseMediaItemResult } from "./hooks";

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
