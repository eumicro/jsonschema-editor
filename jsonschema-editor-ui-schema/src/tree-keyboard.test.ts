import { describe, expect, it } from "vitest";
import { nextTabIndex, nextTreeItemIndex } from "./tree-keyboard.js";

describe("nextTreeItemIndex", () => {
  it("moves with arrows and clamps at the ends", () => {
    expect(nextTreeItemIndex("ArrowDown", 0, 3)).toBe(1);
    expect(nextTreeItemIndex("ArrowUp", 0, 3)).toBe(0);
    expect(nextTreeItemIndex("End", 0, 3)).toBe(2);
    expect(nextTreeItemIndex("Home", 2, 3)).toBe(0);
    expect(nextTreeItemIndex("Enter", 1, 3)).toBeNull();
  });
});

describe("nextTabIndex", () => {
  it("wraps with left and right arrows", () => {
    expect(nextTabIndex("ArrowRight", 2, 3)).toBe(0);
    expect(nextTabIndex("ArrowLeft", 0, 3)).toBe(2);
    expect(nextTabIndex("Enter", 1, 3)).toBeNull();
  });
});
