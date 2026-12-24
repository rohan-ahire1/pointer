import type { ReactNode } from "react";
import styles from "./PatternScene.module.css";

/**
 * One tiny algorithm run per pattern, drawn in a 240×130 box. `draw(frame)` is
 * pure: it returns the picture for one moment, and CSS transitions carry each
 * element (matched by key) to the next. `rest` is the frame shown while still.
 */
export type Scene = { frames: number; rest: number; draw: (frame: number) => ReactNode };

type Tone = "plain" | "now" | "window" | "done" | "past" | "note";

const W = 240;

function Cell({
  x,
  y,
  s = 26,
  w = s,
  t,
  tone = "plain",
  show = true,
}: {
  x: number;
  y: number;
  s?: number;
  w?: number;
  t?: string | number;
  tone?: Tone;
  show?: boolean;
}) {
  return (
    <g className={styles.shape} style={{ transform: `translate(${x}px, ${y}px)`, opacity: show ? 1 : 0 }}>
      <rect className={styles.box} data-tone={tone} width={w} height={s} rx={Math.min(7, s / 4)} />
      {t !== undefined && (
        <text className={styles.text} data-tone={tone} x={w / 2} y={s / 2} fontSize={s * 0.52}>
          {t}
        </text>
      )}
    </g>
  );
}

function Node({
  x,
  y,
  r = 12,
  t,
  tone = "plain",
  show = true,
}: {
  x: number;
  y: number;
  r?: number;
  t?: string | number;
  tone?: Tone;
  show?: boolean;
}) {
  return (
    <g className={styles.shape} style={{ transform: `translate(${x}px, ${y}px)`, opacity: show ? 1 : 0 }}>
      <circle className={styles.box} data-tone={tone} r={r} />
      {t !== undefined && (
        <text className={styles.text} data-tone={tone} fontSize={r * 1.05}>
          {t}
        </text>
      )}
    </g>
  );
}

function Edge({ a, b, on = false }: { a: readonly number[]; b: readonly number[]; on?: boolean }) {
  return <line className={styles.edge} data-on={on} x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} />;
}

/** The arrow-and-letter marker that sits under a cell. `x` is its centre. */
function Tag({
  x,
  y,
  t,
  tone = "now",
  show = true,
}: {
  x: number;
  y: number;
  t: string;
  tone?: "now" | "ink";
  show?: boolean;
}) {
  return (
    <g className={styles.shape} style={{ transform: `translate(${x}px, ${y}px)`, opacity: show ? 1 : 0 }}>
      <path className={styles.tag} data-tone={tone} d="M0 0 L5 6 H9 V21 H-9 V6 H-5 Z" />
      <text className={styles.text} data-tone={tone === "ink" ? "ink" : "now"} y={14} fontSize={10}>
        {t}
      </text>
    </g>
  );
}

function Label({
  x = W / 2,
  y,
  children,
  show = true,
}: {
  x?: number;
  y: number;
  children: ReactNode;
  show?: boolean;
}) {
  return (
    <text className={styles.label} x={x} y={y} style={{ opacity: show ? 1 : 0 }}>
      {children}
    </text>
  );
}

/** Left edges of `n` cells of size `s`, centred in the box. */
function rowX(n: number, s = 26, gap = 5): number[] {
  const start = (W - (n * s + (n - 1) * gap)) / 2;
  return Array.from({ length: n }, (_, i) => start + i * (s + gap));
}

const TREE = [
  [120, 22],
  [66, 62],
  [174, 62],
  [38, 104],
  [94, 104],
  [146, 104],
  [202, 104],
] as const;
const TREE_EDGES = [
  [0, 1],
  [0, 2],
  [1, 3],
  [1, 4],
  [2, 5],
  [2, 6],
] as const;

// 1 · Two Sum with a hash map. Target 9.
const hashing: Scene = {
  frames: 5,
  rest: 3,
  draw(f) {
    const nums = [1, 5, 3, 4];
    const xs = rowX(4, 28, 8);
    return (
      <>
        <rect className={styles.tray} x={42} y={76} width={156} height={42} rx={10} />
        {nums.map((n, i) => (
          <Cell
            key={`m${i}`}
            x={xs[i]}
            y={f > i && i < 3 ? 83 : 18}
            s={28}
            t={n}
            show={i < 3 && f > i}
            tone={f >= 3 && i === 1 ? "done" : "note"}
          />
        ))}
        {nums.map((n, i) => (
          <Cell
            key={i}
            x={xs[i]}
            y={i === f ? 12 : 18}
            s={28}
            t={n}
            tone={f >= 3 && (i === 1 || i === 3) ? "done" : i === f ? "now" : i < f ? "past" : "plain"}
          />
        ))}
        <Label y={64}>{f < 3 ? `need ${9 - nums[f]}? not yet` : "4 + 5 = 9"}</Label>
      </>
    );
  },
};

// 2 · Sorted two-sum. Target 13.
const twoPointers: Scene = {
  frames: 5,
  rest: 2,
  draw(f) {
    const nums = [1, 3, 4, 6, 9, 11];
    const [l, r] = [
      [0, 5],
      [1, 5],
      [1, 4],
      [2, 4],
      [2, 4],
    ][f];
    const sum = nums[l] + nums[r];
    const xs = rowX(6, 28);
    return (
      <>
        <Label y={26}>
          {sum === 13 ? "4 + 9 = 13" : `${nums[l]} + ${nums[r]} = ${sum}, too ${sum < 13 ? "small" : "big"}`}
        </Label>
        {nums.map((n, i) => (
          <Cell
            key={i}
            x={xs[i]}
            y={44}
            s={28}
            t={n}
            tone={i === l || i === r ? (sum === 13 ? "done" : "window") : i < l || i > r ? "past" : "plain"}
          />
        ))}
        <Tag x={xs[l] + 14} y={78} t="L" tone="ink" />
        <Tag x={xs[r] + 14} y={78} t="R" />
      </>
    );
  },
};

// 3 · Longest run without a repeat.
const slidingWindow: Scene = {
  frames: 7,
  rest: 4,
  draw(f) {
    const s = "abcadb";
    const [l, r] = [
      [0, 0],
      [0, 1],
      [0, 2],
      [1, 3],
      [1, 4],
      [2, 5],
      [2, 5],
    ][f];
    const xs = rowX(6, 28);
    return (
      <>
        <rect
          className={styles.window}
          style={{ transform: `translate(${xs[l] - 6}px, 32px)`, width: xs[r] - xs[l] + 40 }}
          height={40}
          rx={11}
        />
        {[...s].map((c, i) => (
          <Cell key={i} x={xs[i]} y={38} s={28} t={c} tone={i === r ? "now" : i < l ? "past" : "plain"} />
        ))}
        <Tag x={xs[l] + (l === r ? 3 : 14)} y={78} t="L" tone="ink" />
        <Tag x={xs[r] + (l === r ? 25 : 14)} y={78} t="R" />
        <Label y={18}>best {[1, 2, 3, 3, 4, 4, 4][f]}</Label>
      </>
    );
  },
};

// 4 · Running totals, then one subtraction.
const prefixSum: Scene = {
  frames: 6,
  rest: 4,
  draw(f) {
    const nums = [2, 1, 3, 2];
    const sums = [2, 3, 6, 8];
    const xs = rowX(4, 30, 8);
    const ask = f >= 4;
    return (
      <>
        {nums.map((n, i) => (
          <Cell
            key={i}
            x={xs[i]}
            y={14}
            s={30}
            t={n}
            tone={ask ? (i > 0 ? "window" : "past") : i === f ? "now" : "plain"}
          />
        ))}
        {sums.map((n, i) => (
          <Cell
            key={`s${i}`}
            x={xs[i]}
            y={f >= i ? 56 : 40}
            s={30}
            t={n}
            show={f >= i}
            tone={ask && (i === 0 || i === 3) ? "now" : "note"}
          />
        ))}
        <Label y={112}>{ask ? "8 − 2 = 6" : "running total"}</Label>
      </>
    );
  },
};

// 5 · Valid Parentheses.
const stack: Scene = {
  frames: 6,
  rest: 2,
  draw(f) {
    const s = "([])";
    const xs = [22, 54, 86, 118];
    const on = (i: number) => (i === 0 ? f >= 1 && f < 4 : f >= 2 && f < 3);
    const matched = (i: number) => (i === 0 || i === 3 ? f >= 4 : f >= 3);
    return (
      <>
        <path className={styles.edge} data-on d="M176 24 V114 H218 V24" />
        {[...s].map((c, i) => (
          <Cell
            key={i}
            x={xs[i]}
            y={51}
            s={28}
            t={c}
            tone={matched(i) ? "done" : i === f - 1 ? "now" : i < f ? "past" : "plain"}
          />
        ))}
        {[0, 1].map((i) => (
          <Cell
            key={`k${i}`}
            x={on(i) ? 183 : xs[i]}
            y={on(i) ? 80 - i * 32 : 51}
            s={28}
            t={s[i]}
            show={on(i)}
            tone="window"
          />
        ))}
        <Label x={84} y={106}>
          {["", "push", "push", "pop", "pop", "valid"][f]}
        </Label>
      </>
    );
  },
};

// 6 · Find 9.
const binarySearch: Scene = {
  frames: 5,
  rest: 1,
  draw(f) {
    const nums = [1, 3, 4, 6, 8, 9, 12, 15, 17];
    const [lo, hi, mid] = [
      [0, 8, 4],
      [5, 8, 6],
      [5, 5, 5],
      [5, 5, 5],
      [5, 5, 5],
    ][f];
    const xs = rowX(9, 21, 4);
    const hit = f >= 2;
    return (
      <>
        <Label y={26}>{hit ? "found 9" : `${nums[mid]} is too ${nums[mid] < 9 ? "small" : "big"}`}</Label>
        {nums.map((n, i) => (
          <Cell
            key={i}
            x={xs[i]}
            y={i === mid ? 42 : 48}
            s={21}
            t={n}
            tone={i === mid ? (hit ? "done" : "now") : i < lo || i > hi ? "past" : "plain"}
          />
        ))}
        <Tag x={xs[mid] + 10.5} y={74} t="m" />
      </>
    );
  },
};

// 7 · Reverse a linked list, one arrow at a time.
const linkedList: Scene = {
  frames: 5,
  rest: 2,
  draw(f) {
    const xs = [16, 75, 134, 193];
    return (
      <>
        {[0, 1, 2].map((i) => (
          <g
            key={`a${i}`}
            className={styles.shape}
            style={{ transform: `translate(${xs[i] + 46}px, 54px) rotate(${f > i ? -180 : 0}deg)` }}
          >
            <path className={styles.edge} data-on={f > i} d="M-9 0 H8 M2 -6 L9 0 L2 6" />
          </g>
        ))}
        {["A", "B", "C", "D"].map((c, i) => (
          <Cell
            key={c}
            x={xs[i]}
            y={38}
            s={32}
            t={c}
            tone={f >= 4 ? "done" : i === f ? "now" : i < f ? "window" : "plain"}
          />
        ))}
        <Tag x={xs[Math.min(f, 3)] + 16} y={78} t="i" />
      </>
    );
  },
};

// 8 · LRU cache with room for three.
const design: Scene = {
  frames: 5,
  rest: 2,
  draw(f) {
    const order = ["ABC", "CAB", "DCA", "ADC", "ADC"][f];
    const xs = rowX(3, 38, 10);
    return (
      <>
        <rect className={styles.tray} x={39} y={42} width={162} height={56} rx={12} />
        {["A", "B", "C", "D"].map((c) => {
          const at = order.indexOf(c);
          const gone = at < 0;
          return (
            <Cell
              key={c}
              x={gone ? (c === "B" ? 204 : 0) : xs[at]}
              y={51}
              s={38}
              t={c}
              show={!gone}
              tone={at === 0 && f > 0 ? "now" : at === 2 ? "past" : "plain"}
            />
          );
        })}
        <Label y={26}>{["newest first", "get C", "put D, drop B", "get A", "every call O(1)"][f]}</Label>
      </>
    );
  },
};

// 9 · Depth-first walk.
const trees: Scene = {
  frames: 8,
  rest: 3,
  draw(f) {
    const visit = [0, 1, 3, 4, 2, 5, 6];
    const at = (n: number) => visit.indexOf(n);
    return (
      <>
        {TREE_EDGES.map(([a, b]) => (
          <Edge key={b} a={TREE[a]} b={TREE[b]} on={at(b) <= f} />
        ))}
        {TREE.map(([x, y], n) => (
          <Node
            key={n}
            x={x}
            y={y}
            r={at(n) === f ? 15 : 13}
            t={at(n) <= f ? at(n) + 1 : undefined}
            tone={at(n) === f ? "now" : at(n) < f ? "done" : "plain"}
          />
        ))}
      </>
    );
  },
};

// 10 · Look up "car" among cat, car and dog.
const tries: Scene = {
  frames: 5,
  rest: 2,
  draw(f) {
    const at = [
      [26, 62],
      [80, 38],
      [134, 38],
      [196, 20],
      [196, 58],
      [80, 98],
      [134, 98],
      [196, 98],
    ] as const;
    const path = [0, 1, 2, 4];
    const step = Math.min(f, 3);
    return (
      <>
        {[
          [0, 1],
          [1, 2],
          [2, 3],
          [2, 4],
          [0, 5],
          [5, 6],
          [6, 7],
        ].map(([a, b]) => (
          <Edge key={b} a={at[a]} b={at[b]} on={path.indexOf(b) > 0 && path.indexOf(b) <= step} />
        ))}
        {["", "c", "a", "t", "r", "d", "o", "g"].map((c, n) => {
          const i = path.indexOf(n);
          return (
            <Node
              key={n}
              x={at[n][0]}
              y={at[n][1]}
              r={n === 0 ? 8 : 14}
              t={c || undefined}
              tone={i >= 0 && i <= step ? (f === 4 ? "done" : i === step ? "now" : "window") : "plain"}
            />
          );
        })}
      </>
    );
  },
};

// 11 · Push 1 onto a min-heap and let it rise.
const heaps: Scene = {
  frames: 5,
  rest: 1,
  draw(f) {
    // Where each value sits: 3 and 2 step down as 1 passes them.
    const spots: Record<number, number> = {
      2: f >= 2 ? 2 : 0,
      4: 1,
      3: f >= 1 ? 6 : 2,
      7: 3,
      5: 4,
      6: 5,
      1: f >= 2 ? 0 : f >= 1 ? 2 : 6,
    };
    return (
      <>
        {TREE_EDGES.map(([a, b]) => (
          <Edge key={b} a={TREE[a]} b={TREE[b]} on={(b === 6 && f >= 1) || (b === 2 && f >= 2)} />
        ))}
        {[2, 4, 3, 7, 5, 6, 1].map((v) => (
          <Node
            key={v}
            x={TREE[spots[v]][0]}
            y={TREE[spots[v]][1]}
            r={v === 1 ? 15 : 13}
            t={v}
            tone={v === 1 ? (f >= 3 ? "done" : "now") : "plain"}
          />
        ))}
      </>
    );
  },
};

// 12 · Try a branch, hit a wall, undo, try the next.
const backtracking: Scene = {
  frames: 7,
  rest: 3,
  draw(f) {
    const path = [[0], [0, 1], [0, 1, 3], [0, 1, 4], [0, 2], [0, 2, 5], [0, 2, 5]][f];
    const dead = (n: number) => (n === 3 && f >= 2) || (n === 4 && f >= 3) || (n === 1 && f >= 4);
    const won = f >= 5;
    return (
      <>
        {TREE_EDGES.map(([a, b]) => (
          <Edge key={b} a={TREE[a]} b={TREE[b]} on={path.includes(b)} />
        ))}
        {TREE.map(([x, y], n) => (
          <Node
            key={n}
            x={x}
            y={y}
            r={13}
            t={dead(n) ? "×" : won && n === 5 ? "✓" : undefined}
            tone={
              path.includes(n)
                ? won
                  ? "done"
                  : n === path[path.length - 1]
                    ? "now"
                    : "window"
                : dead(n)
                  ? "past"
                  : "plain"
            }
          />
        ))}
      </>
    );
  },
};

// 13 · Breadth-first flood over an island.
const ISLAND = ["01110010", "11011110", "01110100", "00100111"];
const ISLAND_DIST = (() => {
  const dist = ISLAND.map((row) => [...row].map(() => -1));
  let edge: [number, number][] = [[1, 0]];
  dist[1][0] = 0;
  for (let d = 1; edge.length > 0; d++) {
    const next: [number, number][] = [];
    for (const [r, c] of edge) {
      for (const [dr, dc] of [
        [0, 1],
        [1, 0],
        [0, -1],
        [-1, 0],
      ]) {
        const [nr, nc] = [r + dr, c + dc];
        if (ISLAND[nr]?.[nc] !== "1" || dist[nr][nc] >= 0) continue;
        dist[nr][nc] = d;
        next.push([nr, nc]);
      }
    }
    edge = next;
  }
  return dist;
})();
const ISLAND_LAST = Math.max(...ISLAND_DIST.flat());
const graphs: Scene = {
  frames: ISLAND_LAST + 2,
  rest: 4,
  draw(f) {
    const xs = rowX(8, 23, 4);
    return ISLAND_DIST.flatMap((row, r) =>
      row.map((d, c) => (
        <Cell
          key={`${r}${c}`}
          x={xs[c]}
          y={13 + r * 27}
          s={23}
          tone={ISLAND[r][c] === "0" ? "past" : d === f ? "now" : d >= 0 && d < f ? "done" : "plain"}
        />
      )),
    );
  },
};

// 14 · Dijkstra: settle the closest node each time.
const advancedGraphs: Scene = {
  frames: 6,
  rest: 3,
  draw(f) {
    const at = [
      [24, 65],
      [90, 26],
      [90, 104],
      [160, 26],
      [214, 72],
    ] as const;
    const edges = [
      [0, 1, 4],
      [0, 2, 1],
      [2, 1, 2],
      [1, 3, 1],
      [2, 4, 9],
      [3, 4, 3],
    ] as const;
    const settled = [0, 2, 1, 3, 4]; // distances 0, 1, 3, 4, 7
    const dist = [0, 3, 1, 4, 7];
    const best = [
      [0, 2],
      [2, 1],
      [1, 3],
      [3, 4],
    ];
    const done = (n: number) => settled.indexOf(n) <= f;
    return (
      <>
        {edges.map(([a, b, w]) => {
          const on = done(b) && done(a) && best.some(([p, q]) => p === a && q === b);
          return (
            <g key={`${a}${b}`}>
              <Edge a={at[a]} b={at[b]} on={on} />
              <text
                className={styles.weight}
                x={(at[a][0] + at[b][0]) / 2 + (a === 2 && b === 1 ? 9 : 0)}
                y={(at[a][1] + at[b][1]) / 2 - (a === 2 && b === 1 ? 0 : 9)}
              >
                {w}
              </text>
            </g>
          );
        })}
        {at.map(([x, y], n) => (
          <Node
            key={n}
            x={x}
            y={y}
            r={15}
            t={done(n) ? dist[n] : "∞"}
            tone={settled[f] === n ? "now" : done(n) ? "done" : "plain"}
          />
        ))}
      </>
    );
  },
};

// 15 · Climbing stairs: each step adds the two before it.
const dp1: Scene = {
  frames: 6,
  rest: 4,
  draw(f) {
    const ways = [1, 2, 3, 5, 8];
    const xs = rowX(5, 34, 6);
    return ways.map((n, i) => {
      const h = 24 + i * 15;
      const tone: Tone = i === f ? "now" : f < 5 && (i === f - 1 || i === f - 2) ? "window" : i < f ? "done" : "plain";
      return (
        <g key={i}>
          <rect className={styles.box} data-tone={tone} x={xs[i]} y={118 - h} width={34} height={h} rx={7} />
          <text
            className={styles.text}
            data-tone={tone}
            x={xs[i] + 17}
            y={132 - h}
            fontSize={14}
            style={{ opacity: i <= f ? 1 : 0 }}
          >
            {n}
          </text>
        </g>
      );
    });
  },
};

// 16 · Unique Paths: above plus left.
const dp2: Scene = {
  frames: 8,
  rest: 4,
  draw(f) {
    const grid = [
      [1, 1, 1, 1, 1],
      [1, 2, 3, 4, 5],
      [1, 3, 6, 10, 15],
    ];
    const xs = rowX(5, 32, 5);
    return grid.flatMap((row, r) =>
      row.map((n, c) => (
        <Cell
          key={`${r}${c}`}
          x={xs[c]}
          y={12 + r * 37}
          s={32}
          t={r + c <= f ? n : undefined}
          tone={r + c === f ? "now" : f >= 7 && r === 2 && c === 4 ? "done" : r + c < f ? "window" : "plain"}
        />
      )),
    );
  },
};

// 17 · Jump Game: track the furthest square in reach.
const greedy: Scene = {
  frames: 5,
  rest: 1,
  draw(f) {
    const nums = [2, 1, 3, 0, 1, 2];
    const i = Math.min(f, 2);
    const reach = [2, 2, 5][i];
    const xs = rowX(6, 28);
    const done = f >= 3;
    return (
      <>
        <rect
          className={styles.window}
          style={{ transform: `translate(${xs[0] - 5}px, 30px)`, width: xs[reach] - xs[0] + 38 }}
          height={38}
          rx={11}
        />
        {nums.map((n, k) => (
          <Cell key={k} x={xs[k]} y={35} s={28} t={n} tone={done && k === 5 ? "done" : k === i ? "now" : "plain"} />
        ))}
        <Tag x={xs[i] + 14} y={76} t="i" />
        <Label y={18}>{done ? "the end is in reach" : `can reach ${reach}`}</Label>
      </>
    );
  },
};

// 18 · Merge the ones that touch.
const intervals: Scene = {
  frames: 5,
  rest: 1,
  draw(f) {
    const bars = [
      { a: 1, b: f >= 1 ? 6 : 4, y: 18, t: f >= 1 ? "1–6" : "1–4", tone: f >= 1 ? "done" : "plain", show: true },
      { a: 3, b: 6, y: f >= 1 ? 18 : 48, t: "3–6", tone: "now", show: f < 1 },
      { a: 8, b: f >= 2 ? 12 : 10, y: 18, t: f >= 2 ? "8–12" : "8–10", tone: f >= 2 ? "done" : "plain", show: true },
      { a: 9, b: 12, y: f >= 2 ? 18 : 48, t: "9–12", tone: f === 1 ? "now" : "window", show: f < 2 },
    ] as const;
    return (
      <>
        {bars.map((bar, i) => (
          <g
            key={i}
            className={styles.shape}
            style={{ transform: `translate(${bar.a * 17}px, ${bar.y + 6}px)`, opacity: bar.show ? 1 : 0 }}
          >
            <rect
              className={styles.box}
              data-tone={bar.tone}
              style={{ width: (bar.b - bar.a) * 17 }}
              height={26}
              rx={8}
            />
            <text className={styles.text} data-tone={bar.tone} x={((bar.b - bar.a) * 17) / 2} y={13} fontSize={12}>
              {bar.t}
            </text>
          </g>
        ))}
        <path
          className={styles.axis}
          d="M17 98 H221 M17 94 V102 M51 94 V102 M85 94 V102 M119 94 V102 M153 94 V102 M187 94 V102 M221 94 V102"
        />
        <Label y={118}>{["4 intervals", "3 intervals", "2 intervals", "2 intervals", "2 intervals"][f]}</Label>
      </>
    );
  },
};

// 19 · Rotate a matrix: flip over the diagonal, then flip each row.
const geometry: Scene = {
  frames: 5,
  rest: 0,
  draw(f) {
    return (
      <>
        {Array.from({ length: 9 }, (_, n) => {
          const [r, c] = [Math.floor(n / 3), n % 3];
          const [y, x] = f < 1 ? [r, c] : f < 3 ? [c, r] : [c, 2 - r];
          return (
            <Cell
              key={n}
              x={67 + x * 37}
              y={12 + y * 37}
              s={32}
              t={n + 1}
              tone={(["now", "window", "done"] as const)[r]}
            />
          );
        })}
      </>
    );
  },
};

// 20 · n & (n − 1) clears the lowest 1.
const bits: Scene = {
  frames: 5,
  rest: 1,
  draw(f) {
    const cleared = [3, 2, 0]; // positions, in the order they go
    const gone = Math.min(f, 3);
    const xs = rowX(6, 30);
    return (
      <>
        {[..."101100"].map((b, i) => {
          const at = cleared.indexOf(i);
          const off = b === "0" || (at >= 0 && at < gone);
          return (
            <Cell
              key={i}
              x={xs[i]}
              y={at === gone - 1 && at >= 0 ? 48 : 42}
              s={30}
              t={off ? 0 : 1}
              tone={at === gone - 1 && at >= 0 ? "now" : off ? "past" : "window"}
            />
          );
        })}
        <Label y={24}>n &amp; (n − 1)</Label>
        <Label y={106}>
          {gone} {gone === 1 ? "one" : "ones"} cleared
        </Label>
      </>
    );
  },
};

export const SCENES: Record<string, Scene> = {
  "arrays-and-hashing": hashing,
  "two-pointers": twoPointers,
  "sliding-window": slidingWindow,
  "prefix-sum": prefixSum,
  stack,
  "binary-search": binarySearch,
  "linked-list": linkedList,
  design,
  trees,
  tries,
  heaps,
  backtracking,
  graphs,
  "advanced-graphs": advancedGraphs,
  "1-d-dp": dp1,
  "2-d-dp": dp2,
  greedy,
  intervals,
  "math-and-geometry": geometry,
  "bit-manipulation": bits,
};
