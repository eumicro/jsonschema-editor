import { describe, expect, it } from "vitest";
import { Group } from "../model/index.js";
import { createUiElement } from "./ui-editor.js";
import { syncUiI18nPrefix } from "./sync-ui-i18n-prefix.js";
import { VerticalLayout } from "../model/index.js";

describe("ui editor helpers", () => {
  it("uses the provided translator for default labels", () => {
    const group = createUiElement("Group", {
      translate: (key) => (key === "uiDefaults.groupLabel" ? "Group" : key),
    });
    expect(group).toBeInstanceOf(Group);
    expect((group as Group).label).toBe("Group");
  });

  it("relocates i18n messages when the derived prefix changes", () => {
    const root = new VerticalLayout();
    const group = new Group("Person");
    group.i18n = "old.group";
    root.addChild(group);

    const synced = syncUiI18nPrefix(root, [0], null, {
      en: { "old.group.label": "Person" },
    });
    expect(synced.changed).toBe(true);
    expect(synced.messages?.en?.["schema.ui.0.label"]).toBe("Person");
    expect(synced.messages?.en?.["old.group.label"]).toBeUndefined();
  });
});
