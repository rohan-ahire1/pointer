"use client";

import type { CSSProperties } from "react";
import Link from "next/link";
import type { LessonSection } from "@/lib/progress";
import { dueReviews, localDay, useProgress } from "@/lib/progress";
import { SECTION_INDEX, SECTION_LABEL, getContinueLesson } from "@/lib/continue-lesson";
import { chipColorForNumber } from "@/lib/pattern-style";
import { SCENES } from "@/components/PatternScene/scenes";
import styles from "./WelcomeBackBanner.module.css";

const SECTIONS = Object.keys(SECTION_INDEX) as LessonSection[];

/**
 * The way back into the last lesson, shown only when progress exists. The four
 * parts of the lesson are drawn as an array and the logo's orange pointer
 * slides to the one you stopped at. `useProgress`'s server snapshot is always
 * the empty shape (lib/progress/store.ts), so this renders nothing on the
 * server or on the client's first render: no hydration mismatch.
 */
export function WelcomeBackBanner() {
  const { progress } = useProgress();
  const lesson = getContinueLesson(progress);
  const due = dueReviews(progress, localDay()).length;
  const scene = lesson && SCENES[lesson.pattern.slug];

  return (
    <>
      {lesson && (
        <Link
          href={`/patterns/${lesson.pattern.slug}#${lesson.section}`}
          className={styles.banner}
          style={{ "--chip": chipColorForNumber(lesson.pattern.number), "--at": lesson.sectionIndex - 1 } as CSSProperties}
        >
          <span aria-hidden="true" className={styles.scene}>
            {scene && <svg viewBox="0 0 240 130">{scene.draw(scene.rest)}</svg>}
          </span>
          <span className={styles.copy}>
            <span className={styles.eyebrow}>Pick up where you left off</span>
            <span className={`soft ${styles.name}`}>{lesson.pattern.name}</span>
            <span className="sr-only">
              You stopped at part {lesson.sectionIndex} of 4, {lesson.sectionLabel}.
            </span>
            {lesson.done > 0 && (
              <span className={styles.solved}>
                {lesson.done} of {lesson.total} problems solved
              </span>
            )}
          </span>
          <span aria-hidden="true" className={styles.track}>
            {SECTIONS.map((section) => (
              <span
                key={section}
                className={styles.cell}
                data-at={SECTION_INDEX[section] < lesson.sectionIndex ? "before" : section === lesson.section ? "here" : "after"}
              >
                {SECTION_LABEL[section]}
              </span>
            ))}
            <span className={styles.rail}>
              <span className={styles.pointer}>↑</span>
            </span>
          </span>
          <span className={styles.resume}>Resume →</span>
        </Link>
      )}
      {/* Problems ticked on /problems come due even if no lesson was opened. */}
      {due > 0 && (
        <Link href="/progress#review" className={styles.dueLink}>
          {due === 1 ? "1 problem" : `${due} problems`} due for review →
        </Link>
      )}
    </>
  );
}
