"use client";

import { useState } from "react";
import { ChevronDown } from "lucide-react";
import type { prepareDecision } from "../../lib/agent/clef";

type Input = ReturnType<typeof prepareDecision>["input"];

export function PromptExample({ input }: { input: Input }) {
  const [expanded, setExpanded] = useState(false);
  const [notice, setNotice] = useState("");
  const criteria = input.questions.next.criteria;
  const keys = Object.keys(criteria);
  const full = JSON.stringify(input, null, 2);
  const preview = JSON.stringify(input, (key, value) =>
    key === "criteria" ? Object.fromEntries(Object.entries(criteria).slice(0, 3)) : value,
    2,
  ).replace(/(\n        "[^\n]+)(\n      \})/, "$1,\n        ...$2");

  async function copy(text: string, message: string) {
    try {
      await navigator.clipboard.writeText(text);
      setNotice(message);
    } catch {
      setExpanded(true);
      setNotice("Copy unavailable. Select the code to copy it manually.");
    }
  }

  return <div className="prompt-example">
    <pre id="prompt-code" tabIndex={expanded ? 0 : undefined}><code>{expanded ? full : preview}</code></pre>
    <div className="prompt-actions">
      <button type="button" aria-expanded={expanded} aria-controls="prompt-code" onClick={() => setExpanded(!expanded)}>
        <ChevronDown size={14} aria-hidden="true" />{expanded ? "Show fewer criteria" : `Show all ${keys.length} criteria`}
      </button>
      <button type="button" onClick={() => copy(JSON.stringify(criteria, null, 2), "Criteria copied.")}>Copy criteria</button>
      <button type="button" onClick={() => copy(full, "Request copied.")}>Copy full JSON</button>
    </div>
    <span className="copy-notice" role="status">{notice}</span>
  </div>;
}
