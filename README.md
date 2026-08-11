# FotoOwl Media SDK — Take-Home Submission

A headless media SDK ecosystem built on the Pexels API: a framework-agnostic core,
thin per-platform wrappers, independent pure-UI component libraries, and one web app
that wires them together.

## Architecture

```
packages/
  media-core        pure TypeScript — Pexels client, types, event emitter, cache
                     no React, no DOM, no React Native imports
  media-react        React wrapper: MediaProvider + hooks (useMediaSearch,
                     useCuratedFeed, useMediaItem, useMediaEvent, useMediaActivity)
  media-native       same contract, React Native wrapper — no code shared with
                     media-react (see the note in its provider.tsx)
  media-ui-react     headless components: Grid, Lightbox, ReelSwiper (hooks +
                     prop-getters, zero shipped CSS). Does not import media-core
                     or either wrapper — takes data/callbacks purely as props.
  media-ui-native    same contract, React Native (hooks only — see Scoping below)

apps/
  web-app            the ONLY package that imports both media-react (data/auth/
                     events) and media-ui-react (display), and wires them together

skills/
  wiring-media-data.md         teaches an AI coding assistant to use media-react correctly
  using-media-components.md    teaches it to use media-ui-react correctly
```

**Dependency direction**, enforced by convention and called out explicitly in the
skill docs: `app → wrappers → core` and `app → components`, never any other edge.
Wrappers and components never import each other; components never import core; core
never imports either.

## Why this shape

- `media-core` holds the API key and all Pexels-specific logic so it's portable — it
  could power a CLI or a different UI framework with zero changes.
- `media-react`/`media-native` are intentionally thin. If you find business logic in
  a wrapper (retry logic, response shaping, etc.), that's a bug — it belongs in core.
- `media-ui-react`/`media-ui-native` are generic over `{ id: string }`, not
  `MediaItem`, so they have no idea Pexels or media-core exist. That's what makes the
  headless pattern real rather than cosmetic: swap the data source and these packages
  don't change at all.

## Getting started

```bash
npm install
cp apps/web-app/.env.example apps/web-app/.env
# edit apps/web-app/.env and paste a free key from https://www.pexels.com/api/
npm run dev:web
```

Other scripts:

```bash
npm run build          # builds media-core, media-react, media-ui-react in order
npm run typecheck      # tsc --build across the workspace
```

## What's in the app

- Search bar (debounced inside `useMediaSearch`) → falls back to curated/trending
  when the query is empty.
- **Photos tab**: `Grid` with infinite scroll → tap a photo → `Lightbox` with
  keyboard nav (Esc/←/→) and a download action.
- **Videos tab**: `ReelSwiper` — vertical snap paging, active video auto-plays and
  pauses the rest.
- A small "recent activity" panel in the footer, fed by `useMediaEvent`, showing the
  event pattern working end-to-end independent of the SDK's own default console logger.

## Scoping decisions (cut under time pressure)

- **`media-ui-native` ships hooks only, no `.tsx` components.** The hook layer (the
  actual headless logic — active-item tracking, infinite-scroll guarding, lightbox
  state) is complete and mirrors `media-ui-react`'s contract; thin RN component
  wrappers around `<FlatList>`/`<Modal>` were cut because the app deliverable is
  web-only and RN JSX can't be exercised without a device/simulator in this
  environment. Wiring them up is mechanical from here.
- **Video lightbox**: the photo lightbox is fully built; a video item opened from a
  grid (as opposed to the dedicated Reels tab) reuses the same lightbox shell but
  wasn't separately polished, since the Reels view is the primary video experience
  called for in the brief.
- **Testing**: no automated test suite. Given the 8–12hr window, I prioritized
  getting the architecture boundaries and the headless pattern actually correct over
  adding tests around them — happy to talk through what I'd test first (the pager
  hook's request-de-dupe logic and the emitter are the two I'd start with).
- **Docs sites**: SDK/component "deployed docs" are this README plus inline JSDoc on
  every public export, not a separate generated docs site (e.g. TypeDoc), to keep
  the remaining time on the actual architecture and app.

## AI tool usage disclosure

*(Fill this in with what actually happened on your machine — the brief explicitly
asks for this, and asks for a link to the chat transcript(s), so be specific rather
than generic.)*

- **AI-assisted**: —
- **Hand-written / hand-reviewed**: —
- **How the two skill docs were tested**: describe a concrete before/after — e.g. "asked
  [tool] to add a new grid filter without the skill loaded, it imported media-core
  directly into media-ui-react; loaded `using-media-components.md` and re-ran the same
  prompt, it correctly kept the component generic and put the Pexels-specific mapping
  in the app layer instead."
- **Chat link(s)**: —

## Submission checklist

- [ ] GitHub repo link
- [ ] Live deployed URL of the app
- [ ] Deployed URL of the SDK docs
- [ ] Deployed URL of the components docs
- [ ] Link(s) to the AI chat(s) used while building
