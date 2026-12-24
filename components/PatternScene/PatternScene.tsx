"use client";

import { useEffect, useRef, useSyncExternalStore } from "react";
import { getSceneFrame, holdScene, registerScene, releaseScene, subscribeScenes } from "./conductor";
import { SCENES } from "./scenes";
import styles from "./PatternScene.module.css";

const resting = () => -1;

/**
 * A pattern's mini animation. Decorative: the card's own text carries the
 * meaning. Hovering or focusing the link or [data-scene-host] around it plays it.
 */
export function PatternScene({ slug }: { slug: string }) {
  const rootRef = useRef<HTMLSpanElement>(null);
  const scene = SCENES[slug];
  const frame = useSyncExternalStore(subscribeScenes, () => getSceneFrame(slug), resting);

  useEffect(() => {
    const root = rootRef.current;
    if (!root || !scene) return;
    const host = root.closest<HTMLElement>("a, [data-scene-host]") ?? root;
    const unregister = registerScene(slug, host, scene.frames);
    // Touch fires pointerenter too, but there the scroll position decides.
    const enter = (event: PointerEvent) => event.pointerType === "mouse" && holdScene(slug);
    const focus = () => host.matches(":focus-visible") && holdScene(slug);
    const leave = () => releaseScene(slug);
    host.addEventListener("pointerenter", enter);
    host.addEventListener("pointerleave", leave);
    host.addEventListener("focus", focus);
    host.addEventListener("blur", leave);
    return () => {
      unregister();
      host.removeEventListener("pointerenter", enter);
      host.removeEventListener("pointerleave", leave);
      host.removeEventListener("focus", focus);
      host.removeEventListener("blur", leave);
    };
  }, [slug, scene]);

  if (!scene) return null;
  return (
    <span ref={rootRef} className={styles.root} aria-hidden="true">
      <svg viewBox="0 0 240 130" className={styles.svg}>
        {scene.draw(frame < 0 ? scene.rest : frame)}
      </svg>
    </span>
  );
}
