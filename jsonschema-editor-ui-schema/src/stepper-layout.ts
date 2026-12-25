export type StepperStepsDisplayMode = "full" | "compact" | "minimal";

export const STEPPER_STEPS_DISPLAY_MODES: readonly StepperStepsDisplayMode[] = [
  "full",
  "compact",
  "minimal",
];

export function abbreviateStepLabel(label: string, maxLength = 3): string {
  const trimmed = label.trim();
  if (!trimmed) return trimmed;
  if (trimmed.length <= maxLength) return trimmed;
  return `${trimmed.slice(0, maxLength)}…`;
}

export function resolveStepIndicatorLabel(
  mode: StepperStepsDisplayMode,
  fullLabel: string,
  isActive: boolean,
): string | undefined {
  if (isActive) return fullLabel;
  if (mode === "full") return fullLabel;
  if (mode === "compact") return abbreviateStepLabel(fullLabel);
  return undefined;
}

export function stepperStepsOverflows(container: HTMLElement): boolean {
  return container.scrollWidth > container.clientWidth + 1;
}

export function activeStepLabelClipped(container: HTMLElement): boolean {
  const labels = container.querySelectorAll<HTMLElement>(".jse-stepper__step-label");
  if (labels.length === 0) return stepperStepsOverflows(container);
  for (const label of labels) {
    if (label.clientWidth === 0 || label.scrollWidth > label.clientWidth + 1) {
      return true;
    }
  }
  return false;
}
