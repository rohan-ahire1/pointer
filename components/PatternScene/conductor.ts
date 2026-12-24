/**
 * Plays the pattern scenes one at a time. With a mouse, the turn walks from
 * card to card like an index through an array, and hovering or focusing a card
 * takes it over. On touch screens the card nearest the middle plays. One timer
 * serves every scene, and it only runs while a scene is on screen.
 */
const FRAME_MS = 720;

type Entry = { el: HTMLElement; frames: number; visible: boolean };

const entries = new Map<string, Entry>();
const listeners = new Set<() => void>();
let activeId: string | null = null;
let heldId: string | null = null;
let frame = 0;
let paused = false;
let timer: ReturnType<typeof setInterval> | null = null;
let observer: IntersectionObserver | null = null;

function emit() {
  for (const listener of listeners) listener();
}

function activate(id: string | null) {
  activeId = id;
  frame = 0;
  emit();
}

function visibleInOrder(): string[] {
  return [...entries]
    .filter(([, entry]) => entry.visible)
    .sort(([, a], [, b]) => (a.el.compareDocumentPosition(b.el) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1))
    .map(([id]) => id);
}

function nearestToMiddle(ids: string[]): string | null {
  const middle = window.innerHeight / 2;
  let best: string | null = null;
  let bestGap = Infinity;
  for (const id of ids) {
    const rect = entries.get(id)!.el.getBoundingClientRect();
    const gap = Math.abs(rect.top + rect.height / 2 - middle);
    if (gap < bestGap - 1) [best, bestGap] = [id, gap];
  }
  return best;
}

function tick() {
  if (document.hidden) return;
  const ids = visibleInOrder();
  const current = activeId !== null ? entries.get(activeId) : undefined;
  const lastFrame = current ? frame >= current.frames - 1 : true;

  if (heldId !== null) {
    if (activeId !== heldId || lastFrame) activate(heldId);
    else advance();
    return;
  }
  if (ids.length === 0) {
    if (activeId !== null) activate(null);
    return;
  }
  // The scene in play always finishes its run while it can still be seen.
  if (current?.visible && !lastFrame) {
    advance();
    return;
  }
  if (window.matchMedia("(hover: none)").matches) {
    // Two cards can share a row, so take turns when the nearest just played.
    const nearest = nearestToMiddle(ids.length > 1 ? ids.filter((id) => id !== activeId) : ids);
    activate(nearest);
    return;
  }
  activate(ids[(ids.indexOf(activeId ?? "") + 1) % ids.length]);
}

function advance() {
  frame += 1;
  emit();
}

function syncTimer() {
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const run = !paused && !reduced && entries.size > 0;
  if (run && timer === null) timer = setInterval(tick, FRAME_MS);
  if (!run && timer !== null) {
    clearInterval(timer);
    timer = null;
  }
}

export function registerScene(id: string, el: HTMLElement, frames: number): () => void {
  if (typeof IntersectionObserver === "undefined") return () => {};
  observer ??= new IntersectionObserver(
    (changes) => {
      for (const change of changes) {
        for (const entry of entries.values()) if (entry.el === change.target) entry.visible = change.isIntersecting;
      }
    },
    { threshold: 0.7 },
  );
  entries.set(id, { el, frames, visible: false });
  observer.observe(el);
  syncTimer();
  return () => {
    observer?.unobserve(el);
    entries.delete(id);
    if (heldId === id) heldId = null;
    if (activeId === id) activate(null);
    syncTimer();
  };
}

/** Hover or focus: this scene plays now and keeps looping until released. */
export function holdScene(id: string) {
  heldId = id;
  if (timer !== null && activeId !== id) activate(id);
}

export function releaseScene(id: string) {
  if (heldId === id) heldId = null;
}

export function setScenesPaused(next: boolean) {
  paused = next;
  syncTimer();
  if (paused) activate(null);
  else emit();
}

export function subscribeScenes(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export const getActiveScene = () => activeId;
export const getScenesPaused = () => paused;
/** The scene's current frame, or -1 while it is resting. */
export const getSceneFrame = (id: string) => (activeId === id ? frame : -1);
export const getSceneElement = (id: string) => entries.get(id)?.el ?? null;
