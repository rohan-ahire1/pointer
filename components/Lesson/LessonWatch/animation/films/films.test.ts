import { readFileSync, statSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { getPatterns } from "@/content";
import { parseVtt } from "../captions";
import { FILMS } from ".";
import { STEPS, STEP_AT } from "./SlidingWindowFilm";

describe("films", () => {
  for (const pattern of getPatterns()) {
    const { slug } = pattern;
    const film = FILMS[slug];
    if (!film || pattern.status !== "live") continue;
    const { video } = pattern;

    it(`${slug}: length, captions, transcript and voice agree`, () => {
      const cues = parseVtt(readFileSync(`public${video.captions}`, "utf8"));
      expect(film.durationSec).toBe(video.durationSec);
      expect(cues.map((cue) => cue.text).join(" ")).toBe(video.transcript.map((beat) => beat.text).join(" "));
      cues.forEach((cue, i) => {
        expect(cue.end).toBeGreaterThan(cue.start);
        expect(cue.end).toBeLessThanOrEqual(cues[i + 1]?.start ?? video.durationSec);
      });
      expect(statSync(`public/video/${slug}.mp3`).size).toBeGreaterThan(100_000);
    });
  }

  it("sliding window: every step of the trace has its own moment, in order", () => {
    expect(STEP_AT).toHaveLength(STEPS.length);
    expect([...STEP_AT].sort((a, b) => a - b)).toEqual(STEP_AT);
  });
});
