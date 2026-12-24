"use client";

import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import type { ChangeEvent, CSSProperties, KeyboardEvent as ReactKeyboardEvent } from "react";
import { CodeText } from "@/components/PatternCode/CodeText";
import { CODE_LANG_LABELS, setCodeLang, useCodeLang, type CodeLang } from "@/lib/code-lang";
import { tokenize } from "@/lib/highlight";
import type { Step, Visualizer } from "../types";
import { applyGuess, nextGuessStep, START_GUESSING, type Guessing } from "./predict";
import { readSharedRun, sharedRunUrl } from "./share";
import styles from "./VisualizerPlayer.module.css";

type Speed = 0.5 | 1 | 2;

/** Playback speed -> ms per step (design/visualizer-spec.md: 0.5x/1x/2x -> 1800/900/450). */
const SPEED_MS: Record<Speed, number> = { 0.5: 1800, 1: 900, 2: 450 };
const SPEEDS: readonly Speed[] = [0.5, 1, 2];

type VisualizerPlayerProps<I, S> = {
  visualizer: Visualizer<I, S>;
};

const CODE_LANGS: readonly CodeLang[] = ["ts", "py"];

const subscribeNever = () => () => {};

function isParseError<I>(parsed: I | { error: string }): parsed is { error: string } {
  return typeof parsed === "object" && parsed !== null && "error" in parsed;
}

function guessStatus(guessing: Guessing, finished: boolean): string {
  if (finished) {
    if (guessing.asked === 0) return "Nothing left to guess. Reset to go again.";
    return `Done. ${guessing.firstTry} of ${guessing.asked} right first time. Reset to go again.`;
  }
  if (guessing.last === "right") return "✓ Right. Which line runs next?";
  if (guessing.last === "wrong") return "✕ Not that one. One more try.";
  if (guessing.last === "revealed") return "Here’s where it went. Which line runs next?";
  return "Which line runs next? Click it.";
}

/**
 * Shared player UI for every pattern visualizer (design/visualizer-spec.md):
 * input field, presets, Back / Step / Play-Pause / Reset, speed, keyboard
 * shortcuts, step counter, scrubber, share link, narration, code panel
 * with its language toggle, and "guess the next line" mode. Each visualizer
 * only supplies `trace` + a small `View` — everything else (including this
 * component) is generic over `<I, S>`.
 */
export function VisualizerPlayer<I, S>({ visualizer }: VisualizerPlayerProps<I, S>) {
  const { id, title, code, python, parseInput, presets, trace, View, inputLabel, inputHint, inputMaxLength = 10 } =
    visualizer;

  const [raw, setRaw] = useState<string>(presets[0] ?? "");
  const [stepIndex, setStepIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState<Speed>(1);
  const [guessing, setGuessing] = useState<Guessing | null>(null);
  const [copyStatus, setCopyStatus] = useState("");

  const storedLang = useCodeLang();
  const lang: CodeLang = python ? storedLang : "ts";

  const inputId = useId();
  const hintId = useId();
  const errorId = useId();
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const noteRef = useRef<HTMLDivElement>(null);
  const viewRef = useRef<HTMLDivElement>(null);
  const codeRef = useRef<HTMLDivElement>(null);
  // Whether any part of the player is on screen. The phone transport bar
  // (fixed to the viewport bottom) only shows while it is, so it never
  // covers the rest of the lesson or the footer.
  const [inView, setInView] = useState(false);

  const parsed = useMemo(() => parseInput(raw), [parseInput, raw]);
  const error = isParseError(parsed) ? parsed.error : null;

  const steps = useMemo<Step<S>[]>(() => {
    if (isParseError(parsed)) return [];
    return trace(parsed);
  }, [parsed, trace]);

  const hasSteps = steps.length > 0;
  const clampedIndex = hasSteps ? Math.min(stepIndex, steps.length - 1) : 0;
  const currentStep = hasSteps ? steps[clampedIndex] : undefined;

  const lastIndex = steps.length - 1;
  const atEnd = hasSteps && clampedIndex >= lastIndex;

  const shownCode = lang === "py" && python ? python.code : code;
  const codeTokens = useMemo(() => shownCode.map((line) => tokenize(line, lang)), [shownCode, lang]);
  // Every step's highlighted lines in the language on screen. Line numbers
  // differ between languages, so guess mode has to compare these, not `lines`.
  const shownLines = useMemo(() => {
    if (lang !== "py" || !python) return steps.map((entry) => entry.lines);
    return steps.map((entry) => [
      ...new Set(entry.lines.map((line) => python.lines[line]).filter((line) => line >= 0)),
    ]);
  }, [lang, python, steps]);
  const activeLines = shownLines[clampedIndex] ?? [];
  const guessTarget = guessing ? nextGuessStep(shownLines, clampedIndex) : -1;

  const stopTimer = useCallback(() => {
    if (timerRef.current !== null) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  // New input (typed or preset) always restarts at the first step, paused.
  // Adjusted during render rather than in an effect — React's documented
  // "adjusting state when a prop changes" pattern (a state value tracking
  // the previous input, compared during render — not a ref, which must not
  // be read or written during render) — so it takes effect before the
  // first paint of the new input, with no extra render pass.
  const [prevRaw, setPrevRaw] = useState(raw);
  if (prevRaw !== raw) {
    setPrevRaw(raw);
    if (stepIndex !== 0) setStepIndex(0);
    if (playing) setPlaying(false);
    if (guessing) setGuessing(START_GUESSING);
  }

  // A share link opens at the run it was copied from. The server has no query
  // string to read, so this picks it up on the first client render after
  // hydration, in the same adjust-during-render style as above.
  const search = useSyncExternalStore(
    subscribeNever,
    () => window.location.search,
    () => "",
  );
  const [seenSearch, setSeenSearch] = useState("");
  if (search !== seenSearch) {
    setSeenSearch(search);
    const shared = readSharedRun(search, id);
    if (shared && !isParseError(parseInput(shared.input))) {
      setRaw(shared.input);
      setPrevRaw(shared.input);
      setStepIndex(shared.stepIndex);
    }
  }

  // The crossed-out line means a different line in the other language.
  const [prevLang, setPrevLang] = useState(lang);
  if (prevLang !== lang) {
    setPrevLang(lang);
    if (guessing?.wrongLine != null) setGuessing({ ...guessing, wrongLine: null, misses: 0, last: null });
  }

  // Unmount cleanup.
  useEffect(() => stopTimer, [stopTimer]);

  useEffect(() => {
    const panel = panelRef.current;
    if (!panel || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting));
    observer.observe(panel);
    return () => observer.disconnect();
  }, []);

  // The note and the picture only ever grow during a run, so nothing below
  // them jumps while stepping. New input or a new width starts over.
  useLayoutEffect(() => {
    const boxes = [noteRef.current, viewRef.current];
    const forget = () => {
      for (const box of boxes) if (box) box.style.minHeight = "";
    };
    window.addEventListener("resize", forget);
    return () => {
      window.removeEventListener("resize", forget);
      forget();
    };
  }, [raw]);
  useLayoutEffect(() => {
    for (const box of [noteRef.current, viewRef.current]) {
      if (box) box.style.minHeight = `${box.offsetHeight}px`;
    }
  }, [raw, clampedIndex]);

  // Long solutions scroll beside the picture; keep the running line in sight.
  useEffect(() => {
    const list = codeRef.current;
    const running = list?.querySelectorAll<HTMLElement>("[data-active]");
    if (!list || !running?.length) return;
    const top = running[0].offsetTop;
    const last = running[running.length - 1];
    const bottom = last.offsetTop + last.offsetHeight;
    if (top < list.scrollTop || bottom > list.scrollTop + list.clientHeight) {
      list.scrollTop = Math.max(0, top - list.clientHeight / 3);
    }
  }, [clampedIndex, lang]);

  const clearGuess = useCallback(() => {
    setGuessing((prev) => (prev ? { ...prev, misses: 0, last: null, wrongLine: null } : prev));
  }, []);

  const step = useCallback(
    (delta: number) => {
      clearGuess();
      setStepIndex((prev) => {
        const max = steps.length - 1;
        if (max < 0) return 0;
        return Math.max(0, Math.min(max, prev + delta));
      });
    },
    [steps.length, clearGuess],
  );

  const jumpTo = useCallback(
    (index: number) => {
      clearGuess();
      setPlaying(false);
      setStepIndex(index);
    },
    [clearGuess],
  );

  const reset = useCallback(() => {
    stopTimer();
    setPlaying(false);
    setStepIndex(0);
    setGuessing((prev) => (prev ? START_GUESSING : prev));
  }, [stopTimer]);

  const togglePlay = useCallback(() => {
    if (!hasSteps || guessing) return;
    setPlaying((prev) => {
      if (prev) return false;
      if (clampedIndex >= steps.length - 1) setStepIndex(0);
      return true;
    });
  }, [hasSteps, guessing, clampedIndex, steps.length]);

  function toggleGuessing() {
    stopTimer();
    setPlaying(false);
    if (guessing) {
      setGuessing(null);
      return;
    }
    if (atEnd) setStepIndex(0);
    setGuessing(START_GUESSING);
  }

  function guessLine(line: number) {
    if (!guessing || guessTarget < 0) return;
    const result = applyGuess(guessing, line, shownLines[guessTarget]);
    setGuessing(result.state);
    if (result.advance) setStepIndex(guessTarget);
  }

  async function copyLink() {
    const url = sharedRunUrl(window.location.href, id, raw, clampedIndex);
    // The address bar updates too, so the link is still there if the clipboard says no.
    window.history.replaceState(null, "", url);
    setSeenSearch(window.location.search);
    try {
      await navigator.clipboard.writeText(url);
      setCopyStatus("Link copied");
    } catch {
      setCopyStatus("Copy blocked. The link is in your address bar.");
    }
  }

  // Drives autoplay; restarts whenever speed changes while playing, and
  // stops itself (and flips `playing` off) once it reaches the last step.
  useEffect(() => {
    if (!playing || !hasSteps) {
      stopTimer();
      return;
    }
    stopTimer();
    timerRef.current = setInterval(() => {
      setStepIndex((prev) => {
        const max = steps.length - 1;
        if (prev >= max) {
          stopTimer();
          setPlaying(false);
          return prev;
        }
        return prev + 1;
      });
    }, SPEED_MS[speed]);
    return stopTimer;
  }, [playing, speed, steps.length, hasSteps, stopTimer]);

  function handleInputChange(event: ChangeEvent<HTMLInputElement>) {
    setRaw(event.target.value);
    setCopyStatus("");
  }

  function loadPreset(value: string) {
    setRaw(value);
    // Reloading the example already shown should still restart it.
    reset();
  }

  function handleKeyDown(event: ReactKeyboardEvent<HTMLDivElement>) {
    const target = event.target as HTMLElement | null;
    const tag = target?.tagName;
    // Ignore shortcuts while typing in the input field...
    if (tag === "INPUT" || tag === "TEXTAREA") return;
    // ...or when a modifier is held, so ⌘R, Alt+← and friends keep working.
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    // ...or when Space/Enter is what activates a focused button.
    if (tag === "BUTTON" && (event.key === " " || event.key === "Enter")) return;

    if (event.key === "ArrowRight") {
      event.preventDefault();
      step(1);
    } else if (event.key === "ArrowLeft") {
      event.preventDefault();
      step(-1);
    } else if (event.key === "Home") {
      event.preventDefault();
      jumpTo(0);
    } else if (event.key === "End" && hasSteps) {
      event.preventDefault();
      jumpTo(lastIndex);
    } else if (event.key === " ") {
      event.preventDefault();
      togglePlay();
    } else if (event.key === "r" || event.key === "R") {
      event.preventDefault();
      reset();
    }
  }

  const stepLabel = hasSteps ? `Step ${clampedIndex + 1} of ${steps.length}` : "Fix the input to see the trace";
  const srSummary =
    currentStep && hasSteps
      ? `Step ${clampedIndex + 1} of ${steps.length}. ${currentStep.sr}`.trim()
      : "No trace yet — fix the input above.";
  const playLabel = playing ? "Pause" : atEnd ? "Replay ↻" : "Play ▶";

  return (
    <div
      ref={panelRef}
      className={styles.panel}
      data-in-view={inView}
      data-player
      role="group"
      aria-label={`${title} visualizer. Use left and right arrow keys to step, Home and End to jump, Space to play, R to reset.`}
      tabIndex={0}
      onKeyDown={handleKeyDown}
    >
      <div className={styles.header}>
        <h3 className={`soft ${styles.title}`}>{title}</h3>

        <div className={styles.inputRow}>
          <label htmlFor={inputId} className={styles.inputLabel}>
            {inputLabel ?? "Input"}
          </label>
          <input
            id={inputId}
            value={raw}
            onChange={handleInputChange}
            maxLength={inputMaxLength}
            autoComplete="off"
            spellCheck={false}
            aria-describedby={error ? `${hintId} ${errorId}` : hintId}
            aria-invalid={error ? true : undefined}
            className={styles.input}
            style={{ "--input-ch": inputMaxLength } as CSSProperties}
          />
          {presets.length > 0 && (
            <div className={styles.presets}>
              <span className={styles.orTry}>or try</span>
              {presets.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => loadPreset(preset)}
                  aria-label={`Load example ${preset}`}
                  aria-pressed={raw === preset}
                  className={styles.presetChip}
                >
                  <span>{preset}</span>
                </button>
              ))}
            </div>
          )}
        </div>
        <div className={styles.hintRow}>
          {inputHint && (
            <span id={hintId} className={styles.hint}>
              {inputHint}
            </span>
          )}
          <div className={styles.share}>
            <span role="status" className={styles.copyStatus}>
              {copyStatus}
            </span>
            <button type="button" onClick={copyLink} disabled={!hasSteps} className={styles.linkButton}>
              Copy link to this step
            </button>
          </div>
        </div>
        {error && (
          <span id={errorId} role="alert" className={styles.error}>
            {error}
          </span>
        )}
      </div>

      <div className={styles.stage} data-stage>
        <div
          ref={noteRef}
          className={styles.narration}
          data-done={atEnd}
          aria-live={playing ? "off" : "polite"}
          aria-atomic="true"
        >
          <span key={hasSteps ? clampedIndex : "empty"} className={styles.narrationNote}>
            {currentStep?.note ?? "Nothing to trace yet."}
          </span>
          <span className="sr-only">{srSummary}</span>
        </div>

        <div ref={viewRef} className={styles.view}>
          {currentStep ? (
            <View step={currentStep} input={parsed as I} />
          ) : (
            <p className={styles.emptyState}>Fix the input above to see the trace.</p>
          )}
        </div>
      </div>

      <div className={styles.code}>
        <div className={styles.codeHeader}>
          {python ? (
            <div role="group" aria-label="Code language" className={styles.segmented}>
              {CODE_LANGS.map((value) => (
                <button key={value} type="button" onClick={() => setCodeLang(value)} aria-pressed={lang === value}>
                  {CODE_LANG_LABELS[value]}
                </button>
              ))}
            </div>
          ) : (
            <span className={styles.codeTitle}>{CODE_LANG_LABELS[lang]}</span>
          )}
          <button
            type="button"
            onClick={toggleGuessing}
            disabled={!hasSteps}
            aria-pressed={guessing !== null}
            className={styles.guessToggle}
          >
            Guess the next line
          </button>
        </div>
        <span role="status" className={styles.guessStatus}>
          {guessing ? guessStatus(guessing, guessTarget < 0) : ""}
        </span>
        {/* Focusable so keyboard users can scroll it when the solution is
            taller than the picture beside it. */}
        <div
          ref={codeRef}
          role="list"
          aria-label={`${CODE_LANG_LABELS[lang]} solution`}
          className={styles.codeList}
          tabIndex={0}
        >
          {shownCode.map((line, index) => {
            const active = activeLines.includes(index);
            const wrong = guessing?.wrongLine === index;
            const lineClass = wrong ? styles.codeLineWrong : active ? styles.codeLineActive : styles.codeLine;
            const mark = wrong ? "✕" : active ? (guessing?.last === "right" ? "✓" : "▶") : "";
            const body = (
              <>
                <span aria-hidden="true" className={styles.codeMark}>
                  {mark}
                </span>
                <span aria-hidden="true" className={styles.codeLineNumber}>
                  {index + 1}
                </span>
                <span
                  className={styles.codeText}
                  style={{ "--indent": `${line.search(/\S|$/) + 2}ch` } as CSSProperties}
                >
                  {line === "" ? " " : <CodeText tokens={codeTokens[index]} />}
                </span>
              </>
            );
            return (
              <div key={index} role="listitem" data-active={active || undefined}>
                {guessing && guessTarget >= 0 && line.trim() !== "" ? (
                  <button
                    type="button"
                    onClick={() => guessLine(index)}
                    aria-label={`Line ${index + 1}: ${line.trim()}`}
                    className={`${lineClass} ${styles.codeLineButton}`}
                  >
                    {body}
                  </button>
                ) : (
                  <div className={lineClass}>{body}</div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* One bar for every width. It sticks to the bottom of the window while
          the player is taller than it; below 768px it is fixed there and only
          shows while the player is on screen (data-in-view), so it never
          covers the Solve section or footer. */}
      <div className={styles.transport}>
        <div className={styles.controls}>
          <button type="button" onClick={reset} aria-label="Reset to the first step" className={styles.iconButton}>
            <ResetIcon />
          </button>
          <button type="button" onClick={() => step(-1)} disabled={!hasSteps} className={styles.button}>
            ← Back
          </button>
          <button
            type="button"
            onClick={togglePlay}
            disabled={!hasSteps || guessing !== null}
            className={styles.buttonPlay}
          >
            {playLabel}
          </button>
          <button type="button" onClick={() => step(1)} disabled={!hasSteps} className={styles.button}>
            Step →
          </button>
        </div>
        <div className={styles.progressRow}>
          <input
            type="range"
            min={0}
            max={Math.max(lastIndex, 0)}
            value={clampedIndex}
            disabled={!hasSteps}
            onChange={(event) => jumpTo(Number(event.target.value))}
            aria-label="Jump to a step"
            aria-valuetext={stepLabel}
            className={styles.scrubber}
            style={{ "--done": `${lastIndex > 0 ? (clampedIndex / lastIndex) * 100 : 0}%` } as CSSProperties}
          />
          <span className={styles.stepLabel}>{stepLabel}</span>
        </div>
        <div role="group" aria-label="Playback speed" className={`${styles.segmented} ${styles.speed}`}>
          {SPEEDS.map((value) => (
            <button key={value} type="button" onClick={() => setSpeed(value)} aria-pressed={speed === value}>
              {value}×
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

function ResetIcon() {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.4"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
      <polyline points="3 3 3 8 8 8" />
    </svg>
  );
}
