import { describe, expect, it } from "vitest";
import { labelMapControls } from "./map-control-label.js";

function control(options: {
  className?: string;
  title?: string;
  text?: string;
  ariaLabel?: string;
  iconClass?: string;
}): HTMLElement {
  const attributes = new Map<string, string>();
  if (options.title) attributes.set("title", options.title);
  if (options.ariaLabel) attributes.set("aria-label", options.ariaLabel);
  const classNames = (options.className ?? "").split(" ").filter(Boolean);
  const icon = options.iconClass
    ? ({ classList: options.iconClass.split(" ") } as unknown as HTMLElement)
    : null;

  return {
    classList: classNames,
    textContent: options.text ?? "",
    querySelector() {
      return icon;
    },
    getAttribute(name: string) {
      return attributes.get(name) ?? null;
    },
    setAttribute(name: string, value: string) {
      attributes.set(name, value);
    },
  } as unknown as HTMLElement;
}

describe("labelMapControls", () => {
  it("replaces the Geoman placeholder name with a usable title", () => {
    const named = control({
      className: "leaflet-control",
      title: "Draw polygon",
      ariaLabel: "leaflet-buttons-control-button",
    });
    const alreadyNamed = control({
      className: "leaflet-control",
      title: "Zoom in",
      ariaLabel: "Zoom in",
    });
    const root = {
      querySelectorAll: () => [named, alreadyNamed],
    } as unknown as ParentNode;

    labelMapControls(root);

    expect(named.getAttribute("aria-label")).toBe("Draw polygon");
    expect(alreadyNamed.getAttribute("aria-label")).toBe("Zoom in");
  });

  it("names Geoman toolbar buttons from their icon class", () => {
    const polygon = control({
      className: "leaflet-buttons-control-button",
      title: "leaflet-buttons-control-button",
      ariaLabel: "leaflet-buttons-control-button",
      iconClass: "control-icon leaflet-pm-icon-polygon",
    });
    const root = {
      querySelectorAll: () => [polygon],
    } as unknown as ParentNode;

    labelMapControls(root);

    expect(polygon.getAttribute("aria-label")).toBe("Draw polygon");
    expect(polygon.getAttribute("title")).toBe("Draw polygon");
  });
});
