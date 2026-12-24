import Link from "next/link";
import { PATTERN_COUNT, getPatternGroups, getPatterns } from "@/content";
import { groupNumberRange } from "@/lib/pattern-style";
import { PatternCard } from "@/components/PatternCard/PatternCard";
import { WelcomeBackBanner } from "@/components/Home/WelcomeBackBanner/WelcomeBackBanner";
import { HeroStage } from "@/components/Home/HeroStage/HeroStage";
import { WindowHeadline } from "@/components/Home/WindowHeadline/WindowHeadline";
import { SceneToggle, SceneWalker } from "@/components/PatternScene/SceneWalker";
import { JsonLd } from "@/components/JsonLd/JsonLd";
import { SITE_URL } from "@/lib/site";
import styles from "./page.module.css";

const CODE_LINES = ["while seen.has(s[r])", "  seen.delete(s[l])", "  l++", "seen.add(s[r])"];
const PRACTICE_ROWS = [
  { title: "Best Time to Buy and Sell Stock", done: true },
  { title: "Longest Substring", done: true },
  { title: "Minimum Window Substring", done: false },
];

const FEATURE_TILES = [
  {
    title: "Watch",
    bg: "var(--tint-yellow)",
    body: "A one-minute animation shows why the idea works before you see any code.",
    // eslint-disable-next-line @next/next/no-img-element -- static export serves images as they are
    art: <img src="/video/sliding-window.jpg" alt="" loading="lazy" className={styles.poster} />,
  },
  {
    title: "Play",
    bg: "var(--tint-mint)",
    body: "Type your own input and step forward or back, one line of code at a time.",
    art: (
      <span className={styles.code}>
        {CODE_LINES.map((line) => (
          <span key={line}>{line}</span>
        ))}
      </span>
    ),
  },
  {
    title: "Practise",
    bg: "var(--tint-lilac)",
    body: "Solve a short, ordered list of real interview problems. Your progress is saved.",
    art: (
      <span className={styles.checklist}>
        {PRACTICE_ROWS.map((row) => (
          <span key={row.title} data-done={row.done}>
            <span className={styles.check}>{row.done ? "✓" : ""}</span>
            {row.title}
          </span>
        ))}
      </span>
    ),
  },
];

const SHARP_LINKS = [
  { href: "/drill", title: "Pattern drill", body: "Read a problem and name the pattern. Ten quick questions." },
  {
    href: "/cheatsheet",
    title: "Cheat sheet",
    body: `All ${PATTERN_COUNT} patterns on one page. Print it for the night before.`,
  },
];

/** Home (design/mocks/C2-Home.dc.html / C2-Home-Dark.dc.html). */
export default function HomePage() {
  const patterns = getPatterns();
  const firstLive = patterns.find((pattern) => pattern.status === "live");
  const groups = getPatternGroups();
  return (
    <>
      <JsonLd data={{ "@context": "https://schema.org", "@type": "WebSite", name: "Pointer", url: SITE_URL }} />
      <WelcomeBackBanner />

      <section className={styles.hero}>
        <div className={styles.heroCopy}>
          <p className={styles.eyebrow}>{PATTERN_COUNT} patterns. zero memorizing.</p>
          <h1 className={`soft ${styles.title}`}>
            Algorithms you can <WindowHeadline>watch move.</WindowHeadline>
          </h1>
          <p className={styles.lead}>
            Every interview pattern, explained with a one-minute animation and a visualizer you can poke, pause and step
            through.
          </p>
          <div className={styles.heroActions}>
            {firstLive && (
              <Link href={`/patterns/${firstLive.slug}`} className={styles.primaryButton}>
                Start with {firstLive.name} →
              </Link>
            )}
            {firstLive && (
              <Link href={`/patterns/${firstLive.slug}#watch`} className={styles.secondaryButton}>
                ▶ Watch 60s
              </Link>
            )}
          </div>
        </div>
        <div className={styles.heroVisual}>
          <HeroStage />
        </div>
      </section>

      <section id="patterns" aria-labelledby="patterns-h" className={styles.patternsSection}>
        <div className={styles.patternsHead}>
          <h2 id="patterns-h" className={`soft ${styles.patternsHeading}`}>
            Pick a pattern
          </h2>
          <SceneToggle />
        </div>
        <SceneWalker className={styles.groups}>
          {groups.map((group) => (
            <div key={group.key} className={styles.group}>
              <div className={styles.groupHead}>
                <h3 className={styles.groupTitle}>{group.label.toUpperCase()}</h3>
                <span className={styles.groupBlurb}>{group.description}</span>
                <span className={styles.groupRange}>{groupNumberRange(group.patterns)}</span>
              </div>
              <ul className={styles.grid}>
                {group.patterns.map((pattern) => (
                  <li key={pattern.slug}>
                    <PatternCard pattern={pattern} variant="compact" />
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </SceneWalker>
      </section>

      <section className={styles.features} aria-label="How Pointer teaches a pattern">
        {FEATURE_TILES.map((tile) => (
          <div key={tile.title} className={styles.featureTile}>
            <span aria-hidden="true" className={styles.featureArt} style={{ background: tile.bg }}>
              {tile.art}
            </span>
            <h3 className={`soft ${styles.featureTitle}`}>{tile.title}</h3>
            <p className={styles.featureBody}>{tile.body}</p>
          </div>
        ))}
      </section>

      <section aria-labelledby="sharp-h" className={styles.sharp}>
        <h2 id="sharp-h" className={`soft ${styles.patternsHeading}`}>
          Keep it sharp
        </h2>
        <div className={styles.sharpGrid}>
          {SHARP_LINKS.map((link) => (
            <Link key={link.href} href={link.href} className={styles.sharpLink}>
              <span className={`soft ${styles.sharpTitle}`}>{link.title}</span>
              <span className={styles.sharpBody}>{link.body}</span>
              <span aria-hidden="true" className={styles.sharpArrow}>
                →
              </span>
            </Link>
          ))}
        </div>
      </section>
    </>
  );
}
