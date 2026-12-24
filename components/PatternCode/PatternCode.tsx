"use client";

import { useState } from "react";
import type { CSSProperties } from "react";
import { CODE_LANG_LABELS, useCodeLang } from "@/lib/code-lang";
import { tokenize } from "@/lib/highlight";
import type { PatternGuide } from "@/content/guides";
import styles from "./PatternCode.module.css";

type PatternCodeProps = {
  template: PatternGuide["template"];
  patternName: string;
  /** Puts this h4 and the copy button in a row above the code. */
  heading?: string;
  /** What the code is, for the copy button and the code block's label. */
  kind?: "template" | "solution";
  /** Wrap long lines under their own indent instead of scrolling sideways. */
  wrap?: boolean;
};

/** Splits highlighted code into lines, each with the depth it's indented by. */
function toLines(tokens: ReturnType<typeof tokenize>) {
  const lines: ReturnType<typeof tokenize>[] = [[]];
  for (const token of tokens) {
    token.text.split("\n").forEach((text, index) => {
      if (index > 0) lines.push([]);
      if (text) lines[lines.length - 1].push({ ...token, text });
    });
  }
  return lines.map((parts) => ({
    parts,
    indent: parts.map((part) => part.text).join("").search(/\S|$/),
  }));
}

/** A pattern's code skeleton in the reader's language, with a copy button. */
export function PatternCode({ template, patternName, heading, kind = "template", wrap = false }: PatternCodeProps) {
  const lang = useCodeLang();
  const [copyStatus, setCopyStatus] = useState("");
  const code = template[lang];

  async function copy() {
    try {
      await navigator.clipboard.writeText(code);
      setCopyStatus("Copied");
    } catch {
      setCopyStatus("Copy blocked. Select the code instead.");
    }
  }

  const paint = (tokens: ReturnType<typeof tokenize>) =>
    tokens.map((token, index) =>
      token.kind ? (
        <span key={index} className={styles[token.kind]}>
          {token.text}
        </span>
      ) : (
        token.text
      ),
    );
  const tokens = tokenize(code, lang);

  const controls = (
    <div className={styles.footer} data-no-print>
      <button
        type="button"
        onClick={copy}
        aria-label={`Copy the ${patternName} ${kind}`}
        className={styles.copy}
      >
        Copy
      </button>
      <span role="status" className={styles.status}>
        {copyStatus}
      </span>
    </div>
  );

  return (
    <div className={styles.root}>
      {heading && (
        <div className={styles.header}>
          <h4 className={styles.heading}>{heading}</h4>
          {controls}
        </div>
      )}
      {/* Long lines scroll unless wrapped, so the block has to be reachable by keyboard. */}
      <pre
        tabIndex={wrap ? undefined : 0}
        aria-label={`${patternName} ${kind} in ${CODE_LANG_LABELS[lang]}`}
        className={`${styles.code}${wrap ? ` ${styles.wrap}` : ""}`}
      >
        <code>
          {wrap
            ? toLines(tokens).map(({ parts, indent }, index) => (
                <span key={index} className={styles.line} style={{ "--indent": `${indent + 2}ch` } as CSSProperties}>
                  {parts.length ? paint(parts) : "\n"}
                </span>
              ))
            : paint(tokens)}
        </code>
      </pre>
      {!heading && controls}
    </div>
  );
}
