import React, { useState } from "react";
import { useMediaEvent } from "media-react";
import { PhotoGrid } from "./components/PhotoGrid";
import { VideoReels } from "./components/VideoReels";

type Tab = "photos" | "videos";

export function App() {
  const [query, setQuery] = useState("");
  const [tab, setTab] = useState<Tab>("photos");
  const [activityLog, setActivityLog] = useState<string[]>([]);

  // Demonstrates the app subscribing independently of the default console
  // logger — e.g. this is where you'd wire real analytics (Amplitude,
  // Segment, an in-house events endpoint, whatever).
  useMediaEvent("view", ({ item }) => {
    setActivityLog((log) => [`viewed ${item.type} ${item.id}`, ...log].slice(0, 5));
  });
  useMediaEvent("download", ({ item }) => {
    setActivityLog((log) => [`downloaded ${item.type} ${item.id}`, ...log].slice(0, 5));
  });

  return (
    <div className="app">
      <header className="app-header">
        <h1>FotoOwl Media Explorer</h1>
        <div className="search-row">
          <input
            className="search-bar"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search photos and videos…"
            aria-label="Search media"
          />
          <div className="tabs" role="tablist">
            <button
              role="tab"
              aria-selected={tab === "photos"}
              className={tab === "photos" ? "tab tab--active" : "tab"}
              onClick={() => setTab("photos")}
            >
              Photos
            </button>
            <button
              role="tab"
              aria-selected={tab === "videos"}
              className={tab === "videos" ? "tab tab--active" : "tab"}
              onClick={() => setTab("videos")}
            >
              Videos (Reels)
            </button>
          </div>
        </div>
      </header>

      <main className="app-main">
        {tab === "photos" ? <PhotoGrid query={query} /> : <VideoReels query={query} />}
      </main>

      {activityLog.length > 0 && (
        <footer className="activity-log" aria-live="polite">
          <strong>Recent activity:</strong>
          <ul>
            {activityLog.map((entry, i) => (
              <li key={i}>{entry}</li>
            ))}
          </ul>
        </footer>
      )}
    </div>
  );
}
