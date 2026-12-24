"use client";

import { useEffect, useRef, useSyncExternalStore } from "react";
import type { ReactNode } from "react";
import { getActiveScene, getSceneElement, getScenesPaused, setScenesPaused, subscribeScenes } from "./conductor";
import styles from "./SceneWalker.module.css";

/**
 * Wraps a set of pattern cards and points at the one that's playing: the
 * logo's orange pointer glides to each card in turn, like an index moving
 * through an array.
 */
export function SceneWalker({ children, className }: { children: ReactNode; className?: string }) {
  const rootRef = useRef<HTMLDivElement>(null);
  const pointerRef = useRef<HTMLSpanElement>(null);
  const active = useSyncExternalStore(subscribeScenes, getActiveScene, () => null);

  useEffect(() => {
    const root = rootRef.current;
    const pointer = pointerRef.current;
    if (!root || !pointer) return;
    function place() {
      const card = active === null ? null : getSceneElement(active);
      if (!root || !pointer) return;
      if (!card || !root.contains(card)) {
        pointer.dataset.show = "false";
        return;
      }
      // offset* ignores the card's own hover lift, so the pointer lands square.
      let [x, y] = [card.offsetWidth / 2, card.offsetHeight];
      for (let el: HTMLElement | null = card; el && el !== root; el = el.offsetParent as HTMLElement | null) {
        x += el.offsetLeft;
        y += el.offsetTop;
      }
      pointer.style.transform = `translate(${x}px, ${y}px)`;
      pointer.dataset.show = "true";
    }
    place();
    window.addEventListener("resize", place);
    return () => window.removeEventListener("resize", place);
  }, [active]);

  return (
    <div ref={rootRef} className={`${styles.root}${className ? ` ${className}` : ""}`}>
      {children}
      <span ref={pointerRef} aria-hidden="true" className={styles.pointer} data-show="false">
        <span className={styles.mark}>↑</span>
      </span>
    </div>
  );
}

/** Stops and restarts the walk (WCAG 2.2.2: anything that moves by itself can be paused). */
export function SceneToggle({ compact = false }: { compact?: boolean }) {
  const paused = useSyncExternalStore(subscribeScenes, getScenesPaused, () => false);
  const label = paused ? "Play animations" : "Pause animations";
  return (
    <button
      type="button"
      className={`${styles.toggle}${compact ? ` ${styles.compact}` : ""}`}
      aria-label={compact ? label : undefined}
      onClick={() => setScenesPaused(!paused)}
    >
      <svg viewBox="0 0 24 24" width="15" height="15" fill="currentColor" aria-hidden="true">
        {paused ? <path d="M7 4l13 8-13 8z" /> : <path d="M6 4h4v16H6zM14 4h4v16h-4z" />}
      </svg>
      {!compact && label}
    </button>
  );
}
