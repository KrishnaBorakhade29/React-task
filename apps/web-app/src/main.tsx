import React from "react";
import ReactDOM from "react-dom/client";
import { MediaProvider } from "media-react";
import { App } from "./App";
import "./index.css";

const apiKey = import.meta.env.VITE_PEXELS_API_KEY as string | undefined;

if (!apiKey) {
  // Fail loudly at startup rather than letting every search silently 401 —
  // this is the one config mistake every reviewer will make on first run.
  console.warn(
    "[web-app] VITE_PEXELS_API_KEY is not set. Copy .env.example to .env and add a free key from https://www.pexels.com/api/"
  );
}

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <MediaProvider apiKey={apiKey ?? ""}>
      <App />
    </MediaProvider>
  </React.StrictMode>
);
