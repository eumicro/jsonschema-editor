import type { ReactNode } from "react";
import { JseBadge } from "../../atoms/JseBadge.js";

export interface RuleSummaryItemProps {
  title: string;
  summary: string;
  badge?: string;
  selected?: boolean;
  label?: string;
  onSelect: () => void;
  actions?: ReactNode;
}

export function RuleSummaryItem({ title, summary, badge, selected, label, onSelect, actions }: RuleSummaryItemProps) {
  return (
    <li className={`jse-rule-item${selected ? " jse-rule-item--selected" : ""}`}>
      <button
        type="button"
        className="jse-rule-item__select"
        aria-pressed={selected}
        aria-label={label}
        onClick={onSelect}
      >
        <span className="jse-rule-item__title">
          {title} {badge ? <JseBadge tone="muted">{badge}</JseBadge> : null}
        </span>
        <span className="jse-rule-item__summary">{summary}</span>
      </button>
      {actions ? <div className="jse-rule-item__actions">{actions}</div> : null}
    </li>
  );
}
