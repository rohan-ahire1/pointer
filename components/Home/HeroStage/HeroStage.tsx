"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { ComponentType } from "react";
import { slidingWindowVisualizer } from "@/visualizers/sliding-window";
import { containerWaterVisualizer } from "@/visualizers/container-water";
import { numberOfIslandsVisualizer } from "@/visualizers/number-of-islands";
import { mergeIntervalsVisualizer } from "@/visualizers/merge-intervals";
import type { Step, Visualizer } from "@/visualizers/types";
import styles from "./HeroStage.module.css";

const STEP_MS = 850;
/** Steps the finished run stays up before the next algorithm takes over. */
const HOLD_STEPS = 3;

type Act = {
  slug: string;
  label: string;
  steps: Step<unknown>[];
  input: unknown;
  View: ComponentType<{ step: Step<unknown>; input: unknown }>;
};

function act<I, S>(slug: string, label: string, visualizer: Visualizer<I, S>): Act {
  const input = visualizer.parseInput(visualizer.presets[0]) as I;
  return {
    slug,
    label,
    input,
    steps: visualizer.trace(input),
    View: visualizer.View as unknown as Act["View"],
  };
}

const ACTS: Act[] = [
  act("sliding-window", "Sliding Window", slidingWindowVisualizer),
  act("two-pointers", "Two Pointers", containerWaterVisualizer),
  act("graphs", "Graphs", numberOfIslandsVisualizer),
  act("intervals", "Intervals", mergeIntervalsVisualizer),
];

/**
 * Home's hero: the lessons' own visualizers running their real traces, one
 * algorithm after another. Anyone can pause, scrub or switch.
 */
export function HeroStage() {
  const rootRef = useRef<HTMLDivElement>(null);
  const [at, setAt] = useState({ act: 0, step: 0 });
  const [playing, setPlaying] = useState(true);
  const [onScreen, setOnScreen] = useState(false);

  useEffect(() => {
    const root = rootRef.current;
    if (!root || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(([entry]) => setOnScreen(entry.isIntersecting), { threshold: 0.3 });
    // With reduced motion it waits for someone to press Play.
    const still = requestAnimationFrame(() => {
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) setPlaying(false);
    });
    observer.observe(root);
    return () => {
      cancelAnimationFrame(still);
      observer.disconnect();
    };
  }, []);

  useEffect(() => {
    if (!playing || !onScreen) return;
    const timer = setInterval(() => {
      // Hold the first frame while the intro or another tab covers the page.
      if (document.hidden || document.documentElement.hasAttribute("data-intro")) return;
      setAt((prev) =>
        prev.step >= ACTS[prev.act].steps.length - 1 + HOLD_STEPS
          ? { act: (prev.act + 1) % ACTS.length, step: 0 }
          : { ...prev, step: prev.step + 1 },
      );
    }, STEP_MS);
    return () => clearInterval(timer);
  }, [playing, onScreen]);

  const { steps, input, View, slug, label } = ACTS[at.act];
  const last = steps.length - 1;
  const index = Math.min(at.step, last);
  const step = steps[index];

  return (
    <div ref={rootRef} className={styles.stage}>
      <div role="group" aria-label="Choose an algorithm to watch" className={styles.tabs}>
        {ACTS.map((option, i) => (
          <button
            key={option.slug}
            type="button"
            aria-pressed={i === at.act}
            className={styles.tab}
            onClick={() => setAt({ act: i, step: 0 })}
          >
            {option.label}
          </button>
        ))}
      </div>

      <div className={styles.view} data-act={slug} key={slug}>
        <View step={step} input={input} />
      </div>

      <p className={styles.note}>{step.note}</p>

      <div className={styles.controls}>
        <button
          type="button"
          className={styles.play}
          aria-label={playing ? "Pause" : "Play"}
          onClick={() => setPlaying((on) => !on)}
        >
          <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true">
            {playing ? <path d="M6 4h4v16H6zM14 4h4v16h-4z" /> : <path d="M7 4l13 8-13 8z" />}
          </svg>
        </button>
        <input
          type="range"
          min={0}
          max={last}
          value={index}
          aria-label="Jump to a step"
          aria-valuetext={`Step ${index + 1} of ${steps.length}. ${step.note}`}
          className={styles.scrubber}
          onChange={(event) => {
            setPlaying(false);
            setAt({ act: at.act, step: Number(event.target.value) });
          }}
        />
        <Link href={`/patterns/${slug}`} className={styles.open} aria-label={`Open the ${label} lesson`}>
          Open lesson →
        </Link>
      </div>
    </div>
  );
}
