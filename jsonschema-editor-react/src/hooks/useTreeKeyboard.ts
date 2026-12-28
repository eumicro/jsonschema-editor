import { nextTreeItemIndex } from "@jsonschema-editor/ui-schema";
import type { KeyboardEvent } from "react";

export function onTreeKeydown(event: KeyboardEvent<HTMLElement>): void {
  const tree = event.currentTarget;
  const items = [...tree.querySelectorAll<HTMLElement>('[role="treeitem"]')];
  const current = (event.target as HTMLElement | null)?.closest<HTMLElement>('[role="treeitem"]');
  if (!current) return;

  const index = items.indexOf(current);
  if (event.key === "Enter" || event.key === " ") {
    event.preventDefault();
    current.click();
    return;
  }

  if (event.key === "F2") {
    const edit = current.querySelector<HTMLElement>("[data-jse-tree-action='edit']");
    if (edit) {
      event.preventDefault();
      edit.click();
    }
    return;
  }

  const nextIndex = nextTreeItemIndex(event.key, index, items.length);
  if (nextIndex == null) return;
  event.preventDefault();
  const next = items[nextIndex];
  next.focus();
  next.click();
}
