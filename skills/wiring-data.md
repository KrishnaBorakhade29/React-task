---
name: wiring-media-data
description: Use when building or editing UI that needs to fetch, search, or track activity on Pexels media inside this repo. Covers media-react's provider, hooks, auth, and events. Do NOT use this skill for styling or markup decisions — see using-media-components.md for that.
---

# Wiring media data with `media-react`

This repo's data layer is `media-core` (framework-agnostic Pexels client) wrapped by
`media-react` (hooks). **Never import `media-core` directly in app code or in
`media-ui-react`.** Only `media-react` (or `media-native`) is allowed to import
`media-core`. If you find yourself typing `import ... from "media-core"` anywhere
outside `packages/media-react/src` or `packages/media-native/src`, stop — that's a
dependency-direction violation this repo explicitly forbids.

## 1. The API key lives in exactly one place

`<MediaProvider apiKey={...}>` at the root of the app (see `apps/web-app/src/main.tsx`).
Never thread the key down as a prop, never read `import.meta.env.VITE_PEXELS_API_KEY`
outside `main.tsx`. If a component needs data, it calls a hook — it never needs to know
a key exists.

```tsx
// main.tsx — the ONLY place apiKey is referenced
<MediaProvider apiKey={import.meta.env.VITE_PEXELS_API_KEY}>
  <App />
</MediaProvider>
```

## 2. Fetching a list: `useCuratedFeed` vs `useMediaSearch`

- No query yet / empty search box → `useCuratedFeed(kind)` (trending/curated results).
- User has typed something → `useMediaSearch({ query }, kind)` (debounced internally,
  400ms default — don't add your own debounce on top of it).

Both return the same shape:

```ts
{ items, loading, loadingMore, error, hasNextPage, loadMore, refetch }
```

Pattern for "pick whichever is active" (see `PhotoGrid.tsx` for the real version):

```tsx
const curated = useCuratedFeed("photos");
const searched = useMediaSearch({ query }, "photos");
const feed = query.trim() ? searched : curated;
```

Do not call `.loadMore()` yourself in a scroll handler — hand `feed.loadMore`,
`feed.hasNextPage`, and `feed.loadingMore` straight to `media-ui-react`'s `Grid` or
`useGrid`, which already implements the IntersectionObserver trigger.

## 3. Single item lookups

`useMediaItem(id, kind)` — only needed for deep-linking directly to one item (e.g. a
shareable lightbox URL). The in-app lightbox flow does NOT need this; it already has
the full item from the feed it was opened from.

## 4. Events: `download` and `view`

The SDK emits `download` and `view` events. A default listener already logs both to
the console — you don't need to add your own logging for debugging.

To hook up real tracking (analytics, activity feed, etc.), subscribe independently
with `useMediaEvent`:

```tsx
useMediaEvent("view", ({ item }) => analytics.track("media_viewed", { id: item.id }));
```

To *emit* an event from a UI action, use `useMediaActivity()`:

```tsx
const { reportView, reportDownload } = useMediaActivity();
// call reportView(item) when a lightbox opens on an item
// call reportDownload(item, quality) when a user taps a download button
```

Never call `client.reportDownload(...)` on the client instance directly from app
code — always go through `useMediaActivity()`, which is the stable, hook-shaped
contract app code should depend on.

## 5. Error and loading states are not optional

Every hook returns `loading` and `error`. Any component consuming a feed hook MUST
render a loading state and an error state before rendering `items` — do not assume
happy path. Match the pattern in `PhotoGrid.tsx`:

```tsx
if (feed.loading) return <p>Loading…</p>;
if (feed.error) return <p>Couldn't load: {feed.error.message}</p>;
if (feed.items.length === 0) return <p>No results.</p>;
```

## Checklist before you consider data-wiring code done

- [ ] No `media-core` import outside `media-react`/`media-native`
- [ ] `apiKey` only referenced in the provider mount point
- [ ] Loading + error + empty states all handled
- [ ] Used `useCuratedFeed`/`useMediaSearch`, not a hand-rolled `fetch`
- [ ] Any tracking goes through `useMediaEvent`/`useMediaActivity`, not ad-hoc calls
