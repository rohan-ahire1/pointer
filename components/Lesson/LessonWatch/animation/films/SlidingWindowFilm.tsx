import type { ReactNode } from "react";
import { trace } from "@/visualizers/sliding-window/trace";
import { BODY, DISPLAY, INK, WHITE, paint } from "./paint";
import { between, chance, clamp01, during, easeOut, follow, glide, lerp, smooth, spring, wrap, type Key } from "./timing";

/**
 * Sliding Window, told as a train ride: every wagon carries a letter, and a
 * real window slides along the train. The moves come from the visualizer's own
 * trace, and STEP_AT gives each one the moment the narrator talks about it.
 */
export const LETTERS = "abcabcbb";
export const STEPS = trace(LETTERS);
export const STEP_AT = [
  17.3, // empty window
  20.1, 20.9, 24.0, 24.7, 24.95, 25.35, // a, b, c come into view
  28.6, 32.1, 33.6, // the second a, slide, settle
  36.7, 38.35, 38.9, // b
  39.4, 39.8, 40.15, // c
  40.6, 40.95, 41.3, 41.65, // b, two wagons leave
  42.0, 42.3, 42.6, 42.9, // the last b
  43.1,
];
const BEST_FOUND = 50.0;
const FAREWELL = 51.1;

const PITCH = 200;
const BODY_W = 184;
const X0 = 160;
const RAIL = 800;
const ROOF = RAIL - 262;
const wagonX = (i: number) => X0 + i * PITCH;
const LETTER_COLOR: Record<string, string> = { a: paint.mint, b: paint.lilac, c: paint.sky };

const LEFT: Key[] = STEPS.map((s, i) => [STEP_AT[i], s.state.l]);
const RIGHT: Key[] = STEPS.map((s, i) => [STEP_AT[i], s.state.r + 1]);

/** The ground stands still while the train pulls in and again when it leaves. */
const travelled = (t: number) => {
  const ramp = (from: number, len: number) => {
    const k = Math.max(0, t - from);
    return k < len ? (k * k) / (2 * len) : k - len / 2;
  };
  return 210 * (ramp(2.4, 1.6) - ramp(FAREWELL - 0.4, 1.6));
};
const trainOffset = (t: number) => 2500 * (1 - easeOut(t / 4)) - 2700 * during(t, FAREWELL, 3) ** 2;

export function SlidingWindowFilm({ t }: { t: number }) {
  const at = STEP_AT.findLastIndex((time) => t >= time);
  const state = STEPS[Math.max(0, at)].state;
  const waiting = at >= 0 && at < STEPS.length - 1 && !state.incl && state.r >= 0;
  const repeat = waiting && state.seen.includes(LETTERS[state.r]);
  const twin = repeat ? LETTERS.indexOf(LETTERS[state.r], state.l) : -1;
  const repeatFor = repeat ? t - STEP_AT[RIGHT.findIndex(([, r]) => r === state.r + 1)] : 0;

  const l = follow(t, LEFT, 0.5, spring);
  const r = follow(t, RIGHT, 0.5, spring);
  const riding = between(t, 15.7, 43.4, 1.2);

  // Camera: wide for the whole train, close for the window.
  const middle = wagonX(follow(t, LEFT, 1.4) * 0.5 + follow(t, RIGHT, 1.4) * 0.5);
  const zoom = glide(t, [[0, 0.8], [4.6, 0.92], [15.6, 0.92], [17.4, 1.42], [43, 1.42], [45, 0.94], [51, 0.94], [54, 1]]);
  const camX = lerp(glide(t, [[0, 700], [5, 880], [9, 960], [51, 960]]), lerp(700, middle, 0.62) + 40, riding);
  const camY = glide(t, [[0, 560], [4.6, 470], [15.6, 470], [17.4, 600], [43, 600], [45, 540], [51.4, 540], [54, 470]]);
  const view = (depth: number) =>
    `translate(960 540) scale(${lerp(1, zoom, depth)}) translate(${-lerp(960, camX, depth)} ${-lerp(540, camY, depth)})`;

  const moved = travelled(t);
  const offset = trainOffset(t);

  return (
    <svg viewBox="0 0 1920 1080" width="100%" height="100%" style={{ display: "block" }}>
      <Sky t={t} moved={moved} view={view} />
      <g transform={view(1)}>
        <Track moved={moved} />
        <Runs t={t} />
        <g transform={`translate(${offset} 0)`}>
          <Smoke t={t} moved={moved} />
          <Engine t={t} roll={moved - offset} />
          {[...LETTERS].map((letter, i) => (
            <Wagon
              key={i}
              i={i}
              t={t}
              letter={letter}
              roll={moved - offset}
              alarm={i === state.r && repeat ? repeatFor : i === twin ? repeatFor - 0.25 : -1}
              passed={t > 17.3 && t < 43.2 && i < state.l}
            />
          ))}
        </g>
        <TrainWindow t={t} l={l} r={r} />
        {repeat && <Twins from={twin} to={state.r} age={repeatFor} />}
        <Tickets t={t} />
        <BestRun t={t} />
      </g>
      <Signs t={t} seen={state.seen} added={STEP_AT[Math.max(0, at)]} />
      <Words t={t} />
    </svg>
  );
}

/* ---------- the world ---------- */

type View = (depth: number) => string;

function Sky({ t, moved, view }: { t: number; moved: number; view: View }) {
  return (
    <>
      <defs>
        <linearGradient id="sw-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" style={{ stopColor: paint.soft("sky", 88) }} />
          <stop offset="0.7" style={{ stopColor: paint.soft("peach", 45) }} />
        </linearGradient>
      </defs>
      <rect width="1920" height="1080" fill="url(#sw-sky)" />
      <g transform={view(0.12)}>
        <circle cx="1500" cy="330" r={190 + Math.sin(t * 0.8) * 5} style={{ fill: paint.soft("yellow", 42) }} />
        <circle cx="1500" cy="330" r="128" style={{ fill: paint.yellow }} />
      </g>
      <g transform={view(0.2)}>
        {[0, 1, 2, 3, 4].map((i) => {
          const x = wrap(i * 560 + t * 9 + moved * 0.04, 2800) - 440;
          return <Cloud key={i} x={x} y={110 + chance(i) * 230} size={0.75 + chance(i + 9) * 0.6} />;
        })}
      </g>
      <g transform={view(0.35)}>
        <Hills shift={moved * 0.1} base={650} height={130} span={760} fill={paint.soft("lilac", 62)} />
      </g>
      <g transform={view(0.55)}>
        <Hills shift={moved * 0.24} base={730} height={95} span={560} fill={paint.soft("mint", 70)} />
        <Trees shift={moved * 0.24} />
      </g>
      <g transform={view(0.8)}>
        <Hills shift={moved * 0.52} base={790} height={48} span={900} fill={paint.mint} />
      </g>
    </>
  );
}

function Cloud({ x, y, size }: { x: number; y: number; size: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${size})`} fill={WHITE} opacity="0.92">
      <rect x="0" y="34" width="240" height="56" rx="28" />
      <circle cx="82" cy="42" r="42" />
      <circle cx="146" cy="30" r="56" />
    </g>
  );
}

/** Rolling hills that repeat for ever: one wave, drawn wide and slid along. */
function Hills({ shift, base, height, span, fill }: { shift: number; base: number; height: number; span: number; fill: string }) {
  let d = `M${-2 * span} 1900 V${base}`;
  for (let x = -2 * span; x < 1920 + 3 * span; x += span) {
    d += ` C${x + span * 0.25} ${base - height} ${x + span * 0.3} ${base - height} ${x + span * 0.5} ${base - height * 0.3}`;
    d += ` S${x + span * 0.75} ${base + height * 0.35} ${x + span} ${base}`;
  }
  return <path d={`${d} V1900 Z`} transform={`translate(${wrap(shift, span) - span} 0)`} style={{ fill }} />;
}

function Trees({ shift }: { shift: number }) {
  return (
    <>
      {Array.from({ length: 12 }, (_, i) => {
        const x = wrap(i * 260 + chance(i) * 150 + shift, 3120) - 600;
        const h = 58 + chance(i + 30) * 50;
        return (
          <g key={i} transform={`translate(${x} 742)`}>
            <rect x="-5" y="-26" width="10" height="70" style={{ fill: paint.deep("mint", 45) }} />
            <ellipse cx="0" cy={-h * 0.75} rx={h * 0.42} ry={h * 0.68} style={{ fill: paint.deep("mint", 84) }} />
          </g>
        );
      })}
    </>
  );
}

function Track({ moved }: { moved: number }) {
  const from = -1500;
  const to = 3400;
  return (
    <>
      <rect x={from} y={RAIL + 6} width={to - from} height="1200" style={{ fill: paint.soft("yellow", 62) }} />
      <rect x={from} y={RAIL + 6} width={to - from} height="54" style={{ fill: paint.deep("peach", 88) }} />
      {Array.from({ length: 50 }, (_, i) => (
        <rect key={i} x={from + wrap(i * 98 + moved, 4900)} y={RAIL + 12} width="52" height="22" rx="5" style={{ fill: paint.deep("peach", 46) }} />
      ))}
      <rect x={from} y={RAIL} width={to - from} height="12" style={{ fill: INK }} />
      {Array.from({ length: 34 }, (_, i) => {
        const near = 0.4 + chance(i) * 0.9;
        const x = wrap(i * 173 + moved * (1 + near * 0.5), 5000) + from;
        return (
          <path
            key={i}
            d="M0 0 q-3 -20 -13 -29 M0 0 q0 -26 1 -37 M0 0 q4 -19 14 -26"
            transform={`translate(${x} ${RAIL + 90 + near * 160}) scale(${0.7 + near * 0.6})`}
            fill="none"
            strokeWidth="6"
            strokeLinecap="round"
            style={{ stroke: paint.deep("mint", 78) }}
          />
        );
      })}
    </>
  );
}

/* ---------- the train ---------- */

function Wheel({ x, r, roll }: { x: number; r: number; roll: number }) {
  return (
    <g transform={`translate(${x} ${RAIL - r}) rotate(${-(roll / r) * 57.3})`}>
      <circle r={r - 2} strokeWidth="7" style={{ fill: paint.soft("peach", 45), stroke: INK }} />
      <path d={`M${-r + 8} 0 H${r - 8} M0 ${-r + 8} V${r - 8}`} strokeWidth="5" style={{ stroke: INK }} />
      <circle r="7" style={{ fill: INK }} />
    </g>
  );
}

function Wagon({ i, t, letter, roll, alarm, passed }: { i: number; t: number; letter: string; roll: number; alarm: number; passed: boolean }) {
  const x = wagonX(i) + 8;
  const hop = alarm > 0 ? Math.abs(Math.sin(alarm * 9)) * 26 * Math.exp(-alarm * 2.6) : 0;
  const bob = Math.sin(t * 7 + i * 1.3) * 1.6 - hop;
  const lit = alarm > 0;
  const top = ROOF;
  return (
    <g opacity={passed ? 0.8 : 1}>
      <rect x={x - 20} y={RAIL - 58} width="32" height="11" style={{ fill: INK }} />
      <g transform={`translate(0 ${bob})`}>
        <rect x={x + 6} y={RAIL - 64} width={BODY_W - 12} height="22" rx="6" style={{ fill: INK }} />
        <rect x={x} y={top} width={BODY_W} height="206" rx="18" strokeWidth="6" style={{ fill: LETTER_COLOR[letter], stroke: INK }} />
        <path d={`M${x + 4} ${top + 170} h${BODY_W - 8} v14 q0 18 -18 18 h${-(BODY_W - 44)} q-18 0 -18 -18 Z`} style={{ fill: INK }} opacity="0.14" />
        <rect x={x - 6} y={top - 12} width={BODY_W + 12} height="26" rx="12" strokeWidth="6" style={{ fill: WHITE, stroke: INK }} />
        <rect x={x + 26} y={top + 32} width="132" height="132" rx="26" strokeWidth="5" style={{ fill: lit ? paint.orange : WHITE, stroke: INK }} />
        <text x={x + 92} y={top + 100} textAnchor="middle" dominantBaseline="central" style={{ ...DISPLAY, fontSize: 104, fill: INK }}>
          {letter}
        </text>
      </g>
      <Wheel x={x + 42} r={27} roll={roll} />
      <Wheel x={x + BODY_W - 42} r={27} roll={roll} />
    </g>
  );
}

function Engine({ t, roll }: { t: number; roll: number }) {
  const bob = Math.sin(t * 9) * 1.8;
  const turn = -roll / 42;
  const rodX = Math.cos(turn) * 20;
  const rodY = Math.sin(turn) * 20;
  const line = { stroke: INK, strokeWidth: 6, strokeLinejoin: "round" } as const;
  return (
    <g>
      <g transform={`translate(0 ${bob})`}>
        <path d={`M-268 ${RAIL - 14} L-214 ${RAIL - 74} H-190 V${RAIL - 14} Z`} style={{ ...line, fill: paint.yellow }} />
        <rect x="-222" y={RAIL - 82} width="372" height="30" rx="8" style={{ fill: INK }} />
        <path d="M-164 610 L-176 536 H-104 L-116 610 Z" style={{ ...line, fill: INK }} />
        <rect x="-188" y="516" width="96" height="26" rx="10" style={{ ...line, fill: paint.yellow }} />
        <path d="M-66 606 q0 -42 34 -42 q34 0 34 42 Z" style={{ ...line, fill: paint.yellow }} />
        <rect x="-210" y="602" width="262" height="122" rx="50" style={{ ...line, fill: paint.orange }} />
        <path d="M-118 604 V722 M-44 604 V722" style={{ ...line, stroke: paint.yellow, strokeWidth: 12 }} />
        <circle cx="-214" cy="660" r="24" style={{ ...line, fill: WHITE }} />
        <rect x="22" y="532" width="120" height="192" rx="12" style={{ ...line, fill: paint.orange }} />
        <rect x="46" y="566" width="72" height="70" rx="14" style={{ ...line, fill: paint.soft("sky", 60) }} />
        <rect x="2" y="508" width="160" height="30" rx="14" style={{ ...line, fill: WHITE }} />
      </g>
      <Wheel x={-150} r={42} roll={roll} />
      <Wheel x={-46} r={42} roll={roll} />
      <Wheel x={84} r={42} roll={roll} />
      <path
        d={`M${-150 + rodX} ${RAIL - 42 + rodY} H${84 + rodX}`}
        strokeWidth="13"
        strokeLinecap="round"
        style={{ stroke: INK }}
      />
    </g>
  );
}

function Smoke({ t, moved }: { t: number; moved: number }) {
  const every = 0.34;
  const last = Math.floor(t / every);
  return (
    <>
      {Array.from({ length: 11 }, (_, k) => {
        const n = last - k;
        if (n < 0) return null;
        const age = t - n * every;
        const drift = moved > 0 && t < FAREWELL ? 150 : 90;
        const life = clamp01(age / 3.6);
        return (
          <circle
            key={n}
            cx={-140 + age * drift + chance(n) * 24}
            cy={500 - age * 58 - easeOut(age) * 26 + Math.sin(n + age) * 9}
            r={18 + easeOut(life) * 60}
            fill={WHITE}
            opacity={0.9 * (1 - life) ** 1.2}
          />
        );
      })}
    </>
  );
}

/* ---------- the algorithm ---------- */

/** Every start with every end: 36 runs, drawn one after another above the train. */
const ALL_RUNS = [...LETTERS].flatMap((_, start) => Array.from({ length: LETTERS.length - start }, (_, n) => [start, n + 1] as const));
const RUN_COLORS = [paint.orange, paint.yellow, paint.mint, paint.lilac];

function Runs({ t }: { t: number }) {
  if (t < 9.6 || t > 17) return null;
  const drawn = smooth(during(t, 9.9, 3)) * ALL_RUNS.length;
  const swept = during(t, 15.9, 0.7) ** 2;
  return (
    <g transform={`translate(${swept * 2300} 0)`}>
      {ALL_RUNS.map(([start, size], n) => {
        const grown = easeOut(drawn - n);
        if (grown <= 0) return null;
        return (
          <rect
            key={n}
            x={wagonX(start) + 10}
            y={ROOF - 38 - n * 12.4}
            width={Math.max(10, (size * PITCH - 20) * grown)}
            height="10"
            rx="5"
            strokeWidth="2.5"
            style={{ fill: RUN_COLORS[start % 4], stroke: INK }}
          />
        );
      })}
    </g>
  );
}

function TrainWindow({ t, l, r }: { t: number; l: number; r: number }) {
  if (t < 16.7 || t > 49.4) return null;
  const drop = spring((t - 16.8) / 0.8);
  const leave = during(t, 48.5, 0.8) ** 2;
  const y = lerp(-900, 0, drop) - leave * 1300;
  const left = wagonX(l) - 8;
  const right = Math.max(left + 70, wagonX(r) - 8 + 8);
  const top = ROOF - 48;
  const bottom = RAIL + 30;
  const w = right - left;
  const h = bottom - top;
  const middle = (left + right) / 2;
  const shade = between(t, 17.5, 43.2, 0.7) * 0.36;
  const pull = between(t, 19.2, 20.1, 0.2) * Math.sin(t * 16) * 7;
  const nudge = between(t, 31.3, 32.1, 0.2) * Math.sin(t * 16) * 7;
  const hole = `M${left} ${top + 30} q0 -30 30 -30 h${w - 60} q30 0 30 30 v${h - 60} q0 30 -30 30 h${60 - w} q-30 0 -30 -30 Z`;
  return (
    <>
      <path d={`M-3000 -3000 H6000 V4000 H-3000 Z ${hole}`} fillRule="evenodd" data-shade="" style={{ fill: INK }} opacity={shade} />
      <g transform={`translate(0 ${y})`}>
        <path d={hole} fill="none" strokeWidth="38" style={{ stroke: INK }} />
        <path d={hole} fill="none" strokeWidth="25" style={{ stroke: paint.yellow }} />
        <path d={`M${left + 26} ${top - 7} h${Math.max(0, w - 52)}`} strokeWidth="5" strokeLinecap="round" stroke={WHITE} opacity="0.75" />
        <Handle x={Math.min(left + 22, middle - 37) + nudge} y={bottom + 20} label="L" fill={INK} color={WHITE} />
        <Handle x={Math.max(right - 22, middle + 37) + pull} y={bottom + 20} label="R" fill={paint.orange} color={INK} />
      </g>
    </>
  );
}

function Handle({ x, y, label, fill, color }: { x: number; y: number; label: string; fill: string; color: string }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect x="-30" y="-14" width="60" height="58" rx="17" strokeWidth="6" style={{ fill, stroke: INK }} />
      <text y="16" textAnchor="middle" dominantBaseline="central" style={{ ...DISPLAY, fontSize: 30, fill: color }}>
        {label}
      </text>
    </g>
  );
}

/** Joins the two wagons that carry the same letter. */
function Twins({ from, to, age }: { from: number; to: number; age: number }) {
  if (from < 0) return null;
  const x1 = wagonX(from) + 100;
  const x2 = wagonX(to) + 100;
  const y = ROOF - 74;
  const rise = 44 + (x2 - x1) * 0.13;
  const drawn = easeOut((age - 0.1) / 0.5);
  const tag = spring((age - 0.35) / 0.5);
  return (
    <>
      <path
        d={`M${x2} ${y} C${x2 - 30} ${y - rise} ${x1 + 30} ${y - rise} ${x1} ${y}`}
        pathLength="1"
        fill="none"
        strokeWidth="9"
        strokeLinecap="round"
        strokeDasharray={`${drawn} 1`}
        style={{ stroke: paint.orange }}
      />
      <Pill x={(x1 + x2) / 2} y={y - rise * 0.76} scale={tag} fill={paint.orange}>
        repeat
      </Pill>
    </>
  );
}

function Pill({ x, y, scale, fill, children }: { x: number; y: number; scale: number; fill: string; children: string }) {
  const w = children.length * 21 + 44;
  return (
    <g transform={`translate(${x} ${y}) scale(${Math.max(0, scale)})`}>
      <rect x={-w / 2} y="-28" width={w} height="56" rx="18" strokeWidth="5" style={{ fill, stroke: INK }} />
      <text textAnchor="middle" dominantBaseline="central" style={{ ...DISPLAY, fontSize: 28, fill: INK }}>
        {children}
      </text>
    </g>
  );
}

/** Two punches per wagon, in and out: the reason one trip is enough. */
function Tickets({ t }: { t: number }) {
  if (t < 43.4 || t > FAREWELL + 0.4) return null;
  const last = STEPS[STEPS.length - 1].state.l;
  const gone = during(t, FAREWELL - 0.3, 0.5);
  return (
    <g opacity={1 - gone}>
      {[...LETTERS].map((_, i) => {
        const x = wagonX(i) + 100;
        const came = spring((t - 43.7 - i * 0.07) / 0.5);
        const left = i < last ? spring((t - 44.9 - i * 0.07) / 0.5) : 0;
        return (
          <g key={i}>
            <Punch x={x - (i < last ? 43 : 0)} y={RAIL + 142} scale={came} fill={paint.yellow} label="in" />
            {i < last && <Punch x={x + 43} y={RAIL + 142} scale={left} fill={WHITE} label="out" />}
          </g>
        );
      })}
    </g>
  );
}

function Punch({ x, y, scale, fill, label }: { x: number; y: number; scale: number; fill: string; label: string }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${Math.max(0, scale)})`}>
      <rect x="-39" y="-26" width="78" height="52" rx="16" strokeWidth="5" style={{ fill, stroke: INK }} />
      <text textAnchor="middle" dominantBaseline="central" style={{ ...BODY, fontSize: 30, fill: INK }}>
        {label}
      </text>
    </g>
  );
}

function BestRun({ t }: { t: number }) {
  if (t < BEST_FOUND - 1.2 || t > FAREWELL + 0.5) return null;
  const drawn = easeOut((t - BEST_FOUND + 1.1) / 0.8);
  const y = ROOF - 60;
  const x = wagonX(0) + 10;
  const w = 3 * PITCH - 20;
  return (
    <g opacity={1 - during(t, FAREWELL, 0.4)}>
      <path d={`M${x} ${y + 24} V${y} H${x + w * drawn} V${y + 24}`} fill="none" strokeWidth="13" strokeLinecap="round" strokeLinejoin="round" style={{ stroke: INK }} />
      <g transform={`translate(${x + w / 2} ${y - 84}) scale(${Math.max(0, spring((t - BEST_FOUND) / 0.6))})`}>
        <rect x="-68" y="-66" width="136" height="132" rx="34" strokeWidth="7" style={{ fill: paint.yellow, stroke: INK }} />
        <text textAnchor="middle" dominantBaseline="central" y="4" style={{ ...DISPLAY, fontSize: 96, fill: INK }}>
          3
        </text>
      </g>
    </g>
  );
}

/* ---------- signs and words, fixed to the screen ---------- */

function Signs({ t, seen, added }: { t: number; seen: string[]; added: number }) {
  if (t < 19.8 || t > 45) return null;
  const y = lerp(-260, 0, spring((t - 20) / 0.9)) - 300 * during(t, 43.6, 0.7) ** 2;
  const best = STEPS.reduce((n, s, i) => (t >= STEP_AT[i] ? s.state.best : n), 0);
  const bestAt = STEP_AT[STEPS.findIndex((s) => s.state.best === best)];
  const flip = clamp01((t - bestAt) / 0.35);
  const cheer = best === 3 ? between(t, 26.5, 27.4, 0.2) : 0;
  return (
    <g transform={`translate(0 ${y})`}>
      <Sign x={96} width={524} label="in the window">
        {["a", "b", "c"].map((letter, i) => {
          const here = seen.includes(letter);
          const pop = here ? 1 + 0.16 * Math.sin(clamp01((t - added) / 0.4) * Math.PI) : 1;
          return (
            <g key={letter} transform={`translate(${312 + i * 74} 78) scale(${pop})`}>
              <rect
                x="-31" y="-34" width="62" height="68" rx="17" strokeWidth="5"
                strokeDasharray={here ? undefined : "8 8"}
                style={{ fill: here ? LETTER_COLOR[letter] : "transparent", stroke: here ? WHITE : paint.soft("lilac", 60) }}
              />
              {here && (
                <text textAnchor="middle" dominantBaseline="central" style={{ ...DISPLAY, fontSize: 38, fill: INK }}>
                  {letter}
                </text>
              )}
            </g>
          );
        })}
      </Sign>
      <Sign x={1444} width={380} label="longest run">
        <g transform={`translate(314 78) scale(${1 + cheer * 0.18} ${(1 + cheer * 0.18) * Math.max(0.05, Math.abs(Math.cos(flip * Math.PI)))})`}>
          <rect x="-40" y="-42" width="80" height="84" rx="18" style={{ fill: paint.yellow }} />
          <text textAnchor="middle" dominantBaseline="central" y="2" style={{ ...DISPLAY, fontSize: 56, fill: INK }}>
            {flip < 0.5 ? Math.max(0, best - 1) : best}
          </text>
        </g>
      </Sign>
    </g>
  );
}

function Sign({ x, width, label, children }: { x: number; width: number; label: string; children: ReactNode }) {
  return (
    <g transform={`translate(${x} 0)`}>
      <path d={`M60 -400 V60 M${width - 60} -400 V60`} strokeWidth="10" style={{ stroke: INK }} />
      <g transform="translate(0 44)">
        <rect width={width} height="156" rx="30" strokeWidth="6" style={{ fill: INK, stroke: WHITE }} />
        <text x="36" y="80" dominantBaseline="central" style={{ ...BODY, fontSize: 33, fill: WHITE }}>
          {label}
        </text>
        {children}
      </g>
    </g>
  );
}

function Rise({ t, start, end, x, y, size, anchor = "start", children }: { t: number; start: number; end: number; x: number; y: number; size: number; anchor?: "start" | "middle"; children: string }) {
  if (t < start || t > end + 0.5) return null;
  const up = spring((t - start) / 0.7);
  const out = during(t, end, 0.4) ** 2;
  return (
    <text x={x} y={y + (1 - up) * 70 - out * 60} textAnchor={anchor} opacity={clamp01((t - start) / 0.15) * (1 - out)} style={{ ...DISPLAY, fontSize: size, fill: INK }}>
      {children}
    </text>
  );
}

function Words({ t }: { t: number }) {
  const count = Math.round(smooth(during(t, 9.9, 3)) * ALL_RUNS.length);
  const card = spring((t - FAREWELL - 0.3) / 0.8);
  return (
    <>
      <Rise t={t} start={5.0} end={8.7} x={130} y={210} size={112}>Longest run,</Rise>
      <Rise t={t} start={6.6} end={8.7} x={130} y={335} size={112}>no repeats?</Rise>
      <Rise t={t} start={9.9} end={15.7} x={120} y={250} size={210}>{String(count)}</Rise>
      <Rise t={t} start={13.0} end={15.7} x={132} y={330} size={48}>runs to check</Rise>
      {t > FAREWELL && (
        <g transform={`translate(960 ${lerp(-420, 400, card)})`}>
          <rect x="-690" y="-190" width="1380" height="380" rx="64" fill={WHITE} opacity="0.55" />
          <rect x="-690" y="-190" width="1380" height="380" rx="64" fill="none" strokeWidth="50" style={{ stroke: INK }} />
          <rect x="-690" y="-190" width="1380" height="380" rx="64" fill="none" strokeWidth="34" style={{ stroke: paint.yellow }} />
          <text textAnchor="middle" y="14" style={{ ...DISPLAY, fontSize: 136, fill: INK }}>
            Sliding window
          </text>
          <text textAnchor="middle" y="104" style={{ ...BODY, fontSize: 50, fill: INK }}>
            One pass. O(n) time.
          </text>
        </g>
      )}
    </>
  );
}
