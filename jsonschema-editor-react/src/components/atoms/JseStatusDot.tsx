export interface JseStatusDotProps {
  status: "on" | "off" | "error";
  label: string;
}

export function JseStatusDot({ status, label }: JseStatusDotProps) {
  return <span className={`jse-status-dot jse-status-dot--${status}`} role="img" aria-label={label} title={label} />;
}
