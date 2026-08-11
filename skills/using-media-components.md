---
name: using-media-components
description: Use when building or editing UI markup for grids, lightboxes, or reel/swiper views in this repo using media-ui-react. Covers the headless prop-getter pattern, the styling contract, and accessibility requirements. Do NOT use this skill for data-fetching decisions — see wiring-media-data.md for that.
---

# Using `media-ui-react`'s headless components

`media-ui-react` ships **zero CSS and zero business logic**. It knows nothing about
Pexels, `media-core`, or `media-react` — if you catch yourself importing anything
from `media-core` or `media-react` inside a file that also imports from
`media-ui-react` in a way that suggests the *library* needs it (as opposed to the
*app* wiring them together), you're breaking the layer boundary. Only files in
`apps/web-app/src` are allowed to import both.

## The core idea: prop-getters, not styled components

Every hook (`useGrid`, `useLightbox`, `useReelSwiper`) returns functions like
`getGridProps()`, `getItemProps(item, index)`, `getOverlayProps()` — call them and
spread the result onto **your own** element. The hook supplies behavior (ARIA
attributes, event handlers, refs); you supply the tag, the className, and all CSS.

```tsx
// CORRECT — you own the markup and class names
const { getGridProps, getItemProps, sentinelRef } = useGrid({ items, hasNextPage, loadingMore, onLoadMore });
<div {...getGridProps()} className="my-grid">
  {items.map((item, i) => (
    <div key={item.id} {...getItemProps(item, i)} className="my-grid-cell">
      <MyCustomCard item={item} />
    </div>
  ))}
  <div ref={sentinelRef} />
</div>
```

```tsx
// WRONG — do not fork the component internals to "add styling"
// (there is nothing to fork — go through prop-getters instead)
```

If you only need the default behavior, the pre-built `<Grid>`, `<Lightbox>`, and
`<ReelSwiper>` components (also exported from `media-ui-react`) wrap these hooks with
render props — use those unless you need custom container markup, and pass
`className` for styling instead of expecting any default look.

## Data contract: `GalleryItem`, not `MediaItem`

These components only require `{ id: string }`. They are generic over `T`. Do not add
`MediaItem`-specific fields (`.author`, `.bestSource`, etc.) to any type in this
package — that coupling belongs in the app layer (`apps/web-app`), which already
knows about `MediaItem` from `media-react`.

## Component-specific notes

**Grid** — `hasNextPage` / `loadingMore` / `onLoadMore` come straight from a
`media-react` feed hook, unmodified. The sentinel element (`sentinelRef`) must be
rendered as the last child, after your mapped items, or infinite scroll won't trigger.

**Lightbox** — use the `<Lightbox>` component with a `ref` (`LightboxHandle`) and call
`ref.current.open(index)` from wherever the user triggers it (e.g. a grid item click).
Don't lift `isOpen`/`currentIndex` into app state unless you specifically need to
control it from outside — the uncontrolled ref API is the intended default. Keyboard
handling (Escape/Arrow keys) and initial focus are already wired via
`getOverlayProps()` / `contentRef` — do not add your own `keydown` listener on top of
it, you'll get duplicate handling.

**ReelSwiper** — the container needs a fixed height for CSS scroll-snap to work; don't
render it inside a container with `height: auto`. `onActiveChange` fires once per
active-item change — this is where you play/pause video, not inside `renderItem`
(which re-runs on every item render, not just the active one).

## Accessibility requirements (non-negotiable)

- Every `Grid` item that's clickable must be a real `<button>` or have
  `role="button"` + `tabIndex={0}` + a keyboard handler — a bare `<div onClick>` is
  not acceptable.
- Every image needs real `alt` text from the item data — never `alt=""` for content
  images.
- `Lightbox` content must be reachable by keyboard only (Tab into it, Escape to
  close) — verify this manually before calling a lightbox integration done.

## Checklist before you consider component-usage code done

- [ ] Used prop-getters/render-props, not a copy-pasted fork of the component
- [ ] Item type only requires `{ id }`, no Pexels-specific fields leaked into
      `media-ui-react`
- [ ] Grid sentinel is the last child; Lightbox uses the ref API; ReelSwiper container
      has a fixed height
- [ ] Clickable items are real buttons with alt text; lightbox is keyboard-operable
