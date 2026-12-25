export interface FloatingPanelRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

const STORAGE_PREFIX = "jse.floatingPanel.";

export function clampFloatingPanelRect(
  rect: FloatingPanelRect,
  viewportWidth: number,
  viewportHeight: number,
): FloatingPanelRect {
  const maxX = Math.max(0, viewportWidth - rect.width - 8);
  const maxY = Math.max(0, viewportHeight - 40);
  return {
    ...rect,
    x: Math.min(Math.max(8, rect.x), maxX),
    y: Math.min(Math.max(8, rect.y), maxY),
  };
}

export function centerFloatingPanelRect(
  width: number,
  height: number,
  viewportWidth: number,
  viewportHeight: number,
): FloatingPanelRect {
  return clampFloatingPanelRect(
    {
      x: (viewportWidth - width) / 2,
      y: (viewportHeight - height) / 2,
      width,
      height,
    },
    viewportWidth,
    viewportHeight,
  );
}

function isRect(value: unknown): value is FloatingPanelRect {
  if (!value || typeof value !== "object") return false;
  const rect = value as Record<string, unknown>;
  return (
    typeof rect.x === "number" &&
    typeof rect.y === "number" &&
    typeof rect.width === "number" &&
    typeof rect.height === "number"
  );
}

export function readRememberedFloatingPanelRect(
  key: string,
  storage: Pick<Storage, "getItem"> | undefined = globalThis.sessionStorage,
): FloatingPanelRect | undefined {
  if (!storage) return undefined;
  try {
    const raw = storage.getItem(STORAGE_PREFIX + key);
    if (!raw) return undefined;
    const parsed: unknown = JSON.parse(raw);
    return isRect(parsed) ? parsed : undefined;
  } catch {
    return undefined;
  }
}

export function rememberFloatingPanelRect(
  key: string,
  rect: FloatingPanelRect,
  storage: Pick<Storage, "setItem"> | undefined = globalThis.sessionStorage,
): void {
  if (!storage) return;
  try {
    storage.setItem(STORAGE_PREFIX + key, JSON.stringify(rect));
  } catch {
    // Ignore quota or privacy-mode failures; the in-memory rect still applies.
  }
}

export function initialFloatingPanelRect(options: {
  width: number;
  height: number;
  viewportWidth: number;
  viewportHeight: number;
  persistKey?: string;
  initialX?: number;
  initialY?: number;
  storage?: Pick<Storage, "getItem">;
}): FloatingPanelRect {
  const remembered = options.persistKey
    ? readRememberedFloatingPanelRect(options.persistKey, options.storage)
    : undefined;
  if (remembered) {
    return clampFloatingPanelRect(
      { ...remembered, width: remembered.width || options.width, height: remembered.height || options.height },
      options.viewportWidth,
      options.viewportHeight,
    );
  }
  if (options.initialX !== undefined || options.initialY !== undefined) {
    return clampFloatingPanelRect(
      {
        x: options.initialX ?? 24,
        y: options.initialY ?? 24,
        width: options.width,
        height: options.height,
      },
      options.viewportWidth,
      options.viewportHeight,
    );
  }
  return centerFloatingPanelRect(
    options.width,
    options.height,
    options.viewportWidth,
    options.viewportHeight,
  );
}
