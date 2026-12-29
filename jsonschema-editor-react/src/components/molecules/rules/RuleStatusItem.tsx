import { JseStatusDot } from "../../atoms/JseStatusDot.js";

export interface RuleStatusItemProps {
  title: string;
  status: "on" | "off" | "error";
  statusLabel: string;
  branchLabel: string;
}

export function RuleStatusItem({ title, status, statusLabel, branchLabel }: RuleStatusItemProps) {
  return (
    <li className="jse-rule-status">
      <JseStatusDot status={status} label={statusLabel} />
      <span className="jse-rule-status__title">{title}</span>
      <span className="jse-rule-status__branch">{branchLabel}</span>
    </li>
  );
}
