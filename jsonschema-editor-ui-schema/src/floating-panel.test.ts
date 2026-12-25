import { describe, expect, it } from "vitest";
import {
  centerFloatingPanelRect,
  clampFloatingPanelRect,
  initialFloatingPanelRect,
  readRememberedFloatingPanelRect,
  rememberFloatingPanelRect,
} from "./floating-panel.js";

describe("centerFloatingPanelRect", () => {
  it("places the panel in the viewport center", () => {
    expect(centerFloatingPanelRect(380, 360, 1280, 800)).toEqual({
      x: 450,
      y: 220,
      width: 380,
      height: 360,
    });
  });
});

describe("clampFloatingPanelRect", () => {
  it("keeps the panel inside the viewport", () => {
    expect(
      clampFloatingPanelRect({ x: -40, y: 900, width: 320, height: 280 }, 1280, 800),
    ).toEqual({
      x: 8,
      y: 760,
      width: 320,
      height: 280,
    });
  });
});

describe("remembered floating panel rect", () => {
  it("restores the last stored position", () => {
    const store = new Map<string, string>();
    const storage = {
      getItem: (key: string) => store.get(key) ?? null,
      setItem: (key: string, value: string) => {
        store.set(key, value);
      },
    };

    rememberFloatingPanelRect("ui-attributes", { x: 120, y: 80, width: 380, height: 360 }, storage);
    expect(readRememberedFloatingPanelRect("ui-attributes", storage)).toEqual({
      x: 120,
      y: 80,
      width: 380,
      height: 360,
    });
    expect(
      initialFloatingPanelRect({
        width: 380,
        height: 360,
        viewportWidth: 1280,
        viewportHeight: 800,
        persistKey: "ui-attributes",
        storage,
      }),
    ).toEqual({ x: 120, y: 80, width: 380, height: 360 });
  });

  it("centers the panel when nothing was stored", () => {
    expect(
      initialFloatingPanelRect({
        width: 380,
        height: 360,
        viewportWidth: 1280,
        viewportHeight: 800,
      }),
    ).toEqual({ x: 450, y: 220, width: 380, height: 360 });
  });

  it("ignores invalid stored JSON", () => {
    const storage = {
      getItem: () => "{",
    };
    expect(readRememberedFloatingPanelRect("ui-attributes", storage)).toBeUndefined();
  });

  it("uses explicit coordinates when nothing was stored", () => {
    expect(
      initialFloatingPanelRect({
        width: 320,
        height: 280,
        viewportWidth: 1280,
        viewportHeight: 800,
        initialX: 40,
        initialY: 60,
      }),
    ).toEqual({ x: 40, y: 60, width: 320, height: 280 });
  });
});
