/** Next tree index for arrow, Home, and End keys. Returns null when the key is unused. */
export function nextTreeItemIndex(
  key: string,
  currentIndex: number,
  itemCount: number,
): number | null {
  if (itemCount <= 0 || currentIndex < 0) return null;
  if (key === "Home") return 0;
  if (key === "End") return itemCount - 1;
  if (key === "ArrowDown" || key === "ArrowRight") {
    return Math.min(itemCount - 1, currentIndex + 1);
  }
  if (key === "ArrowUp" || key === "ArrowLeft") {
    return Math.max(0, currentIndex - 1);
  }
  return null;
}

/** Next tab index for Left/Right arrows, wrapping at the ends. */
export function nextTabIndex(key: string, currentIndex: number, itemCount: number): number | null {
  if (itemCount <= 0 || currentIndex < 0) return null;
  if (key === "ArrowRight") return (currentIndex + 1) % itemCount;
  if (key === "ArrowLeft") return (currentIndex - 1 + itemCount) % itemCount;
  return null;
}
