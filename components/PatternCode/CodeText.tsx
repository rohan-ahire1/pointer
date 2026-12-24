import type { CodeToken } from "@/lib/highlight";
import styles from "./PatternCode.module.css";

/** A run of highlighted code, shared by the templates and the visualizer player. */
export function CodeText({ tokens }: { tokens: readonly CodeToken[] }) {
  return tokens.map((token, index) =>
    token.kind ? (
      <span key={index} className={styles[token.kind]}>
        {token.text}
      </span>
    ) : (
      token.text
    ),
  );
}
