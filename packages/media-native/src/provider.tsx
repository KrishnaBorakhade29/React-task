import React, { createContext, useContext, useMemo } from "react";
import { MediaClient, MediaClientConfig } from "media-core";

const MediaClientContext = createContext<MediaClient | null>(null);

export interface MediaProviderProps extends MediaClientConfig {
  children: React.ReactNode;
}

/**
 * RN mirror of media-react's provider. Deliberately not shared code with
 * media-react — the two wrappers must stay independently swappable, and
 * duplicating ~15 lines here is cheaper than introducing a third shared
 * package that both wrappers would need to import.
 */
export function MediaProvider({ children, ...config }: MediaProviderProps) {
  const client = useMemo(() => new MediaClient(config), [config.apiKey]);
  return <MediaClientContext.Provider value={client}>{children}</MediaClientContext.Provider>;
}

export function useMediaClient(): MediaClient {
  const client = useContext(MediaClientContext);
  if (!client) {
    throw new Error("useMediaClient must be used within a <MediaProvider> (media-native)");
  }
  return client;
}
