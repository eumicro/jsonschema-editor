const PLACEHOLDER_LABELS = new Set(["leaflet-buttons-control-button"]);

const ICON_LABELS: Record<string, string> = {
  "leaflet-pm-icon-polygon": "Draw polygon",
  "leaflet-pm-icon-rectangle": "Draw rectangle",
  "leaflet-pm-icon-circle": "Draw circle",
  "leaflet-pm-icon-marker": "Draw marker",
  "leaflet-pm-icon-polyline": "Draw line",
  "leaflet-pm-icon-edit": "Edit layers",
  "leaflet-pm-icon-delete": "Delete layers",
  "leaflet-pm-icon-drag": "Drag layers",
  "leaflet-pm-icon-cut": "Cut layers",
  "leaflet-pm-icon-rotate": "Rotate layers",
};

function usableLabel(value: string | null | undefined): string | undefined {
  const trimmed = value?.trim();
  if (!trimmed || PLACEHOLDER_LABELS.has(trimmed)) return undefined;
  return trimmed;
}

function iconLabel(control: HTMLElement): string | undefined {
  const icon = control.querySelector<HTMLElement>("[class*='leaflet-pm-icon-']");
  if (!icon) return undefined;
  const iconClass = [...icon.classList].find((name) => name.startsWith("leaflet-pm-icon-"));
  return iconClass ? ICON_LABELS[iconClass] : undefined;
}

/** Gives unnamed Leaflet/Geoman toolbar controls an accessible name from title, text, icon, or class. */
export function labelMapControls(root: ParentNode): void {
  const controls = root.querySelectorAll<HTMLElement>(
    ".leaflet-control a, .leaflet-control button, .leaflet-pm-toolbar a, .button-container a",
  );

  for (const control of controls) {
    if (usableLabel(control.getAttribute("aria-label"))) continue;

    const className = [...control.classList].find(
      (name) =>
        (name.startsWith("leaflet-pm-") || name.includes("control")) &&
        !PLACEHOLDER_LABELS.has(name),
    );
    const label =
      usableLabel(control.getAttribute("title")) ||
      usableLabel(control.textContent) ||
      iconLabel(control) ||
      className;
    if (!label) continue;

    control.setAttribute("aria-label", label);
    if (!usableLabel(control.getAttribute("title"))) control.setAttribute("title", label);
  }
}
