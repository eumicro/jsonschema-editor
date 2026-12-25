import { useCallback, useEffect, useRef, useState } from "react";
import {
  clampFloatingPanelRect,
  initialFloatingPanelRect,
  rememberFloatingPanelRect,
  type FloatingPanelRect,
} from "@jsonschema-editor/ui-schema";

export type { FloatingPanelRect };

export interface UseFloatingPanelOptions {
  initialX?: number;
  initialY?: number;
  initialWidth?: number;
  initialHeight?: number;
  minWidth?: number;
  minHeight?: number;
  minimizedHeight?: number;
  persistKey?: string;
}

function viewportSize() {
  if (typeof window === "undefined") return { width: 1280, height: 800 };
  return { width: window.innerWidth, height: window.innerHeight };
}

export function useFloatingPanel(options: UseFloatingPanelOptions = {}) {
  const [open, setOpen] = useState(false);
  const [minimized, setMinimized] = useState(false);
  const width = options.initialWidth ?? 320;
  const height = options.initialHeight ?? 280;
  const [rect, setRect] = useState<FloatingPanelRect>(() => {
    const viewport = viewportSize();
    return initialFloatingPanelRect({
      width,
      height,
      viewportWidth: viewport.width,
      viewportHeight: viewport.height,
      persistKey: options.persistKey,
      initialX: options.initialX,
      initialY: options.initialY,
    });
  });

  const minWidth = options.minWidth ?? 260;
  const minHeight = options.minHeight ?? 160;
  const minimizedHeight = options.minimizedHeight ?? 42;
  const persistKey = options.persistKey;
  const rectRef = useRef(rect);
  rectRef.current = rect;

  const dragStartRef = useRef<{
    x: number;
    y: number;
    rectX: number;
    rectY: number;
  } | null>(null);
  const resizeStartRef = useRef<{
    x: number;
    y: number;
    width: number;
    height: number;
  } | null>(null);

  const persist = useCallback(
    (next: FloatingPanelRect) => {
      if (persistKey) rememberFloatingPanelRect(persistKey, next);
    },
    [persistKey],
  );

  const clampPosition = useCallback((next: FloatingPanelRect): FloatingPanelRect => {
    const viewport = viewportSize();
    return clampFloatingPanelRect(next, viewport.width, viewport.height);
  }, []);

  const onDragMoveRef = useRef<(event: PointerEvent) => void>(() => undefined);
  const onDragEndRef = useRef<() => void>(() => undefined);
  const onResizeMoveRef = useRef<(event: PointerEvent) => void>(() => undefined);
  const onResizeEndRef = useRef<() => void>(() => undefined);

  onDragMoveRef.current = (event: PointerEvent) => {
    const dragStart = dragStartRef.current;
    if (!dragStart) return;
    const next = clampPosition({
      ...rectRef.current,
      x: dragStart.rectX + (event.clientX - dragStart.x),
      y: dragStart.rectY + (event.clientY - dragStart.y),
    });
    rectRef.current = next;
    setRect(next);
  };

  onDragEndRef.current = () => {
    if (dragStartRef.current) persist(rectRef.current);
    dragStartRef.current = null;
    window.removeEventListener("pointermove", onDragMoveRef.current);
    window.removeEventListener("pointerup", onDragEndRef.current);
  };

  onResizeMoveRef.current = (event: PointerEvent) => {
    const resizeStart = resizeStartRef.current;
    if (!resizeStart) return;
    const next = clampPosition({
      ...rectRef.current,
      width: Math.max(minWidth, resizeStart.width + (event.clientX - resizeStart.x)),
      height: Math.max(minHeight, resizeStart.height + (event.clientY - resizeStart.y)),
    });
    rectRef.current = next;
    setRect(next);
  };

  onResizeEndRef.current = () => {
    if (resizeStartRef.current) persist(rectRef.current);
    resizeStartRef.current = null;
    window.removeEventListener("pointermove", onResizeMoveRef.current);
    window.removeEventListener("pointerup", onResizeEndRef.current);
  };

  const startDrag = useCallback(
    (event: React.PointerEvent) => {
      if (event.button !== 0) return;
      dragStartRef.current = {
        x: event.clientX,
        y: event.clientY,
        rectX: rect.x,
        rectY: rect.y,
      };
      window.addEventListener("pointermove", onDragMoveRef.current);
      window.addEventListener("pointerup", onDragEndRef.current);
    },
    [rect.x, rect.y],
  );

  const startResize = useCallback(
    (event: React.PointerEvent) => {
      if (event.button !== 0 || minimized) return;
      event.stopPropagation();
      resizeStartRef.current = {
        x: event.clientX,
        y: event.clientY,
        width: rect.width,
        height: rect.height,
      };
      window.addEventListener("pointermove", onResizeMoveRef.current);
      window.addEventListener("pointerup", onResizeEndRef.current);
    },
    [minimized, rect.height, rect.width],
  );

  const toggleMinimized = useCallback(() => {
    setMinimized((value) => !value);
  }, []);

  const show = useCallback(
    (at?: Partial<FloatingPanelRect>) => {
      // Only reposition when an explicit anchor is provided. Calling show() on
      // every open-effect tick must not allocate a new rect (update-depth loop).
      if (at) {
        setRect((current) => {
          const next = clampPosition({
            x: at.x ?? current.x,
            y: at.y ?? current.y,
            width: at.width ?? current.width,
            height: at.height ?? current.height,
          });
          persist(next);
          return next;
        });
      } else {
        setRect((current) => {
          const next = clampPosition(current);
          persist(next);
          if (
            next.x === current.x &&
            next.y === current.y &&
            next.width === current.width &&
            next.height === current.height
          ) {
            return current;
          }
          return next;
        });
      }
      setMinimized(false);
      setOpen(true);
    },
    [clampPosition, persist],
  );

  const hide = useCallback(() => {
    persist(rectRef.current);
    setOpen(false);
  }, [persist]);

  useEffect(() => {
    return () => {
      onDragEndRef.current();
      onResizeEndRef.current();
    };
  }, []);

  return {
    open,
    minimized,
    rect,
    minimizedHeight,
    startDrag,
    startResize,
    toggleMinimized,
    show,
    hide,
  };
}

export type FloatingPanelController = ReturnType<typeof useFloatingPanel>;

export function anchorPanelNearElement(
  panel: FloatingPanelRect,
  element: HTMLElement,
  panelWidth = panel.width,
): Partial<FloatingPanelRect> {
  const bounds = element.getBoundingClientRect();
  const x = Math.min(bounds.right + 8, window.innerWidth - panelWidth - 16);
  const y = Math.max(16, bounds.top);
  return { x, y };
}
