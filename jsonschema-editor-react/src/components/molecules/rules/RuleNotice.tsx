export interface RuleNoticeProps {
  severity: "error" | "warning" | "info";
  message: string;
}

export function RuleNotice({ severity, message }: RuleNoticeProps) {
  return (
    <p className={`jse-rule-notice jse-rule-notice--${severity}`} role={severity === "error" ? "alert" : "status"}>
      {message}
    </p>
  );
}
