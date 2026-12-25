import type { ComponentType } from "react";
import { AbsoluteFill, Audio, useCurrentFrame } from "remotion";
import { FPS } from "../SlidingWindow";
import { SlidingWindowFilm } from "./SlidingWindowFilm";

type Film = { durationSec: number; Component: ComponentType };

/** Plays a film's drawing in time with its narration. */
function narrated(Drawing: ComponentType<{ t: number }>, voice: string): ComponentType {
  return function NarratedFilm() {
    const t = useCurrentFrame() / FPS;
    return (
      <AbsoluteFill>
        <Drawing t={t} />
        <Audio src={voice} />
      </AbsoluteFill>
    );
  };
}

/** Lessons whose explainer is an illustrated, narrated film. The rest still use PatternVideo. */
export const FILMS: Record<string, Film | undefined> = {
  "sliding-window": { durationSec: 55, Component: narrated(SlidingWindowFilm, "/video/sliding-window.mp3") },
};
