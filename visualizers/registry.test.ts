import { describe, expect, it } from "vitest";
import { getPatterns, getProblems } from "@/content";
import { getVisualizer, visualizers } from "./index";

const patterns = getPatterns();
const problems = getProblems();

/** Inputs beyond the presets, for branches such as an empty stack or no pair found. */
const edgeInputs: [id: string, inputs: string[]][] = [
  ["combination-sum", ["2 4 | 6", "8 9 | 3"]],
  ["container-with-most-water", ["9 0 0 0 9", "5 4 3 2 1"]],
  ["find-min-rotated", ["5", "2 1", "1 2 3 4 5"]],
  ["house-robber", ["5", "0 0 0"]],
  ["implement-trie", ["a | a", "aa ab | b"]],
  ["jump-game", ["1 0", "0 1"]],
  ["max-depth-binary-tree", ["7", "1 2", "1 2 null 3", "1 null 2 3", "5 4 8 11 null 13 4"]],
  ["median-two-heaps", ["7", "-4 0 4"]],
  ["number-of-islands", ["1", "000 000"]],
  ["reverse-linked-list", ["9 -9 0", "-1 -2 -3"]],
  ["two-sum-hash-map", ["1 2 3 | 100", "-5 5 0 | 0"]],
  ["valid-parentheses", ["((", ")", "((()))", "}{"]],
];

describe("visualizer registry", () => {
  it("has every visualizer a lesson asks for", () => {
    for (const pattern of patterns) {
      if (pattern.status !== "live") continue;
      for (const id of [pattern.visualizer, ...(pattern.moreVisualizers ?? [])]) {
        expect(getVisualizer(id), `${pattern.slug}: ${id}`).toBeDefined();
      }
    }
  });

  it("only links a problem to a visualizer its lesson shows", () => {
    for (const problem of problems) {
      if (!problem.visualizer) continue;
      const pattern = patterns.find((p) => p.slug === problem.pattern);
      expect(pattern?.status, problem.slug).toBe("live");
      if (pattern?.status !== "live") continue;
      expect([pattern.visualizer, ...(pattern.moreVisualizers ?? [])], problem.slug).toContain(problem.visualizer);
    }
  });

  it("gives every visualizer a Python version that lines up", () => {
    for (const visualizer of Object.values(visualizers)) {
      const { python, code, id } = visualizer;
      expect(python, id).toBeDefined();
      if (!python) continue;
      expect(python.lines.length, id).toBe(code.length);
      for (const line of python.lines) {
        expect(line, id).toBeGreaterThanOrEqual(-1);
        expect(line, id).toBeLessThan(python.code.length);
      }
    }
  });

  it("highlights something in Python on every preset step", () => {
    for (const visualizer of Object.values(visualizers)) {
      const { python, id } = visualizer;
      if (!python) continue;
      for (const preset of visualizer.presets) {
        const input = visualizer.parseInput(preset);
        expect(input, `${id}: ${preset}`).not.toHaveProperty("error");
        visualizer.trace(input as never).forEach((step, index) => {
          const mapped = step.lines.map((line) => python.lines[line]).filter((line) => line >= 0);
          expect(mapped.length, `${id} "${preset}" step ${index}`).toBeGreaterThan(0);
        });
      }
    }
  });

  it("traces the same input to the same steps every time", () => {
    const presets = Object.values(visualizers).map(({ id, presets }): [string, string[]] => [id, presets]);
    for (const [id, inputs] of [...presets, ...edgeInputs]) {
      const visualizer = getVisualizer(id);
      if (!visualizer) throw new Error(`no visualizer called ${id}`);
      for (const raw of inputs) {
        const input = visualizer.parseInput(raw);
        expect(input, `${id}: ${raw}`).not.toHaveProperty("error");
        const first = visualizer.trace(input as never);
        expect(visualizer.trace(input as never), `${id}: ${raw}`).toEqual(first);
      }
    }
  });
});
