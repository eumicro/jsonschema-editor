import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { openEditorMode, openFormMode, selectExample } from "./helpers";

test.describe("Accessibility", () => {
  test("form view has no serious axe violations", async ({ page }) => {
    await selectExample(page, "person-with-defs");
    await openFormMode(page);
    const results = await new AxeBuilder({ page }).include(".jse-form").analyze();
    const serious = results.violations.filter((item) => item.impact === "serious" || item.impact === "critical");
    expect(serious, JSON.stringify(serious, null, 2)).toEqual([]);
  });

  test("editor view has no serious axe violations", async ({ page }) => {
    await selectExample(page, "person-with-defs");
    await openEditorMode(page);
    const results = await new AxeBuilder({ page }).include(".jse-editor").analyze();
    const serious = results.violations.filter((item) => item.impact === "serious" || item.impact === "critical");
    expect(serious, JSON.stringify(serious, null, 2)).toEqual([]);
  });
});
