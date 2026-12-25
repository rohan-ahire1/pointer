/**
 * Film colours. A film is an illustration, so it keeps its own daylight in both
 * themes: everything is mixed from the accents and the ink that sits on them.
 */
const mix = (a: string, share: number, b: string) => `color-mix(in srgb, ${a} ${share}%, ${b})`;

export const INK = "var(--on-accent)";
export const WHITE = "white";
export const paint = {
  yellow: "var(--yellow)",
  orange: "var(--orange)",
  mint: "var(--mint)",
  lilac: "var(--lilac)",
  peach: "var(--peach)",
  sky: "var(--sky)",
  soft: (token: string, share: number) => mix(`var(--${token})`, share, WHITE),
  deep: (token: string, share: number) => mix(`var(--${token})`, share, INK),
};

export const DISPLAY = { fontFamily: "var(--font-display)", fontWeight: 800, letterSpacing: "-0.03em" } as const;
export const BODY = { fontFamily: "var(--font-body)", fontWeight: 700 } as const;
