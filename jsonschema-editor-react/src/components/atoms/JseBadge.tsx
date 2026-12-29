import type { ReactNode } from "react";

export interface JseBadgeProps {
  children: ReactNode;
  title?: string;
  label?: string;
  tone?: "default" | "muted" | "success" | "warning";
}

export function JseBadge({ children, title, label, tone = "default" }: JseBadgeProps) {
  const className = `jse-badge jse-badge--${tone}`;
  if (label) {
    return (
      <span className={className} title={title} role="img" aria-label={label}>
        {children}
      </span>
    );
  }
  return (
    <span className={className} title={title}>
      {children}
    </span>
  );
}
