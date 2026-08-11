// React Native provides a `fetch` global (via its own polyfill), but the
// TypeScript "DOM" lib isn't appropriate for an RN target. This ambient
// declaration keeps the compiler happy without pulling in DOM types.
declare const fetch: typeof globalThis.fetch;
