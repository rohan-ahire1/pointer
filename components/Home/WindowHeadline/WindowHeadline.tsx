import styles from "./WindowHeadline.module.css";

/**
 * The highlighted half of the headline, drawn as a real sliding window: L stays
 * on "w" while R runs right, and since no letter in "watch move" repeats, the
 * window ends up holding all of it. CSS only, so it plays before hydration.
 */
export function WindowHeadline({ children }: { children: string }) {
  return (
    <span className={styles.root}>
      <span aria-hidden="true" className={styles.window} />
      <span className={styles.text}>{children}</span>
      <span aria-hidden="true" className={styles.left}>
        L
      </span>
      <span aria-hidden="true" className={styles.track}>
        <span className={styles.right}>R</span>
      </span>
    </span>
  );
}
