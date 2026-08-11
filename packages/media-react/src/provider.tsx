import React, { createContext, useContext, useMemo } from "react";
import { MediaClient, MediaClientConfig } from "media-core";

const MediaClientContext = createContext<MediaClient | null>(null);

export interface MediaProviderProps extends MediaClientConfig {
  children: React.ReactNode;
}

/**
 * Owns the single MediaClient instance for the tree. This is the only
 * place an apiKey is ever passed — hooks below never see it directly,
 * they just read the already-configured client off context.
 */
export function MediaProvider({ children, ...config }: MediaProviderProps) {
  // Re-create the client only if the config identity actually changes,
  // not on every render.
  const client = useMemo(() => new MediaClient(config), [config.apiKey]);

  return <MediaClientContext.Provider value={client}>{children}</MediaClientContext.Provider>;
}

/** Low-level escape hatch — most consumers should prefer the hooks in hooks.ts. */
export function useMediaClient(): MediaClient {
  const client = useContext(MediaClientContext);
  if (!client) {
    throw new Error("useMediaClient must be used within a <MediaProvider>");
  }
  return client;
}
