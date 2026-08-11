import type { MediaEventMap, MediaEventName } from "./types";

type Listener<E extends MediaEventName> = (payload: MediaEventMap[E]) => void;

/**
 * Minimal typed pub/sub emitter. Deliberately dependency-free so media-core
 * stays portable (no Node's EventEmitter, no DOM EventTarget).
 */
export class MediaEventEmitter {
  // Stored loosely-typed internally: TypeScript can't prove a Set<Listener<E>>
  // for a generic E matches the per-key indexed type below, since E could in
  // theory be any subtype of the union. The strict, event-specific typing is
  // enforced at the public on/off/emit signatures instead, which is the
  // boundary that actually matters to consumers.
  private listeners = new Map<MediaEventName, Set<Listener<MediaEventName>>>();

  on<E extends MediaEventName>(event: E, listener: Listener<E>): () => void {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, new Set());
    }
    this.listeners.get(event)!.add(listener as Listener<MediaEventName>);
    // Return an unsubscribe function so consumers don't need to keep the
    // original reference around (handy inside React effects).
    return () => this.off(event, listener);
  }

  off<E extends MediaEventName>(event: E, listener: Listener<E>): void {
    this.listeners.get(event)?.delete(listener as Listener<MediaEventName>);
  }

  emit<E extends MediaEventName>(event: E, payload: MediaEventMap[E]): void {
    this.listeners.get(event)?.forEach((listener) => {
      try {
        (listener as Listener<E>)(payload);
      } catch (err) {
        // A misbehaving listener should never break the SDK's own flow.
        console.error(`[media-core] listener for "${event}" threw`, err);
      }
    });
  }

  removeAllListeners(event?: MediaEventName): void {
    if (event) {
      this.listeners.get(event)?.clear();
    } else {
      this.listeners.clear();
    }
  }
}
