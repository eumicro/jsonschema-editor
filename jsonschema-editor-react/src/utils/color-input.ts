/** Maps a CSS color string to `#rrggbb` for `<input type="color">`. */
export function cssColorToInputValue(value: string): string {
  const trimmed = value.trim();
  const hex = /^#([0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i.exec(trimmed);
  if (hex) {
    const raw = hex[1];
    if (raw.length === 3) {
      return `#${raw[0]}${raw[0]}${raw[1]}${raw[1]}${raw[2]}${raw[2]}`.toLowerCase();
    }
    return `#${raw.slice(0, 6)}`.toLowerCase();
  }

  if (typeof document === "undefined" || !trimmed) return "#000000";
  const probe = document.createElement("span");
  probe.style.color = trimmed;
  if (!probe.style.color) return "#000000";
  probe.style.display = "none";
  document.body.appendChild(probe);
  const computed = getComputedStyle(probe).color;
  probe.remove();
  const rgb = /^rgba?\((\d+),\s*(\d+),\s*(\d+)/.exec(computed);
  if (!rgb) return "#000000";
  const toHex = (channel: string) => Number(channel).toString(16).padStart(2, "0");
  return `#${toHex(rgb[1])}${toHex(rgb[2])}${toHex(rgb[3])}`;
}
