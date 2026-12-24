import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { getPatterns } from "@/content";
import { SCENES } from "./scenes";

describe("pattern scenes", () => {
  it("has one scene for every pattern and no extras", () => {
    expect(Object.keys(SCENES).sort()).toEqual(
      getPatterns()
        .map((pattern) => pattern.slug)
        .sort(),
    );
  });

  it.each(Object.entries(SCENES))("%s draws every frame", (_slug, scene) => {
    expect(scene.rest).toBeLessThan(scene.frames);
    for (let frame = 0; frame < scene.frames; frame++) {
      const markup = renderToStaticMarkup(<svg>{scene.draw(frame)}</svg>);
      expect(markup).not.toMatch(/NaN|undefined/);
    }
  });
});
