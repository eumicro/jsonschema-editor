import { expect, test } from "@playwright/test";
import { oneOfSelect, openEditorMode, openFormMode, readFormOutput, selectExample } from "./helpers";

function fieldByLabel(page: import("@playwright/test").Page, label: RegExp) {
  return page.locator(".jse-field").filter({
    has: page.locator(".jse-field__label", { hasText: label }),
  });
}

test.describe("Bibliotheks- und Demo-Fixes", () => {
  test("Pflichtfeld Name ist gekennzeichnet und leer bleibt Abteilung ungewählt", async ({
    page,
  }) => {
    await selectExample(page, "person-with-defs");
    await openFormMode(page);
    await oneOfSelect(page).selectOption("0");

    const nameField = fieldByLabel(page, /^Name/);
    await expect(nameField.locator(".jse-field__required")).toHaveText("*");
    await expect(nameField.locator("input")).toHaveAttribute("aria-required", "true");
    await expect(nameField.locator(".jse-field__hint")).toHaveText("Vollständiger Name");

    const department = fieldByLabel(page, /^Abteilung/).locator("select");
    await expect(department).toHaveValue("");
    const output = await readFormOutput(page);
    expect(output).not.toHaveProperty("abteilung");
  });

  test("oneOf stellt Personendaten nach dem Zurückwechseln wieder her", async ({ page }) => {
    await selectExample(page, "person-with-defs");
    await openFormMode(page);
    await oneOfSelect(page).selectOption("0");
    await fieldByLabel(page, /^Name/).locator("input").fill("Erika Muster");

    await oneOfSelect(page).selectOption("1");
    await expect(fieldByLabel(page, /^Nummer/)).toBeVisible();
    await oneOfSelect(page).selectOption("0");

    await expect(fieldByLabel(page, /^Name/).locator("input")).toHaveValue("Erika Muster");
    const output = await readFormOutput(page);
    expect(output.name).toBe("Erika Muster");
  });

  test("Array-Kopf wiederholt die Bezeichnung nicht als zweites Feld", async ({ page }) => {
    await selectExample(page, "array-list-qa");
    await openFormMode(page);
    const item = page.locator(".jse-array-item").first();
    await expect(item.locator(".jse-array-item__title-input")).toHaveValue("Erstposition");
    await expect(item.locator(".jse-field__label", { hasText: "Bezeichnung" })).toHaveCount(0);
    await expect(item.locator(".jse-field__label", { hasText: "Betrag" })).toBeVisible();
  });

  test("Newsletter-Schalter und Szenario-Auswahl haben Namen", async ({ page }) => {
    await selectExample(page, "field-extensions-qa");
    await openFormMode(page);
    await expect(page.getByRole("switch", { name: "Newsletter" })).toBeVisible();
    await expect(page.locator("#app-example-select")).toHaveAttribute(
      "aria-label",
      "Einsatzszenarien",
    );
  });

  test("Arbeitsbereich-Tabs wechseln mit Pfeiltasten", async ({ page }) => {
    await selectExample(page, "person-with-defs");
    await openFormMode(page);
    const formTab = page.getByRole("tab", { name: "Formular testen" });
    await formTab.focus();
    await page.keyboard.press("ArrowRight");
    await expect(page.getByRole("tab", { name: "Schema bearbeiten" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
  });

  test("Schema-Baum ist per Tastatur fokussierbar", async ({ page }) => {
    await selectExample(page, "person-with-defs");
    await openEditorMode(page);
    const tree = page.locator('[role="tree"]').first();
    const selected = tree.locator('[role="treeitem"][aria-selected="true"]').first();
    await expect(selected).toHaveAttribute("tabindex", "0");
    await selected.focus();
    await page.keyboard.press("ArrowDown");
    await expect(tree.locator('[role="treeitem"][aria-selected="true"]')).toHaveCount(1);
  });

  test("Datumsfelder zeigen das Formular-Locale", async ({ page }) => {
    await selectExample(page, "occupational-health-g37");
    await openFormMode(page);
    await expect(page.locator(".jse-date-input__display").first()).toHaveText("12.06.2026");
    await expect(page.locator("input[type='date']").first()).toHaveValue("2026-06-12");
  });

  test("JSON-Tab übernimmt gültige Daten und behält ungültiges JSON", async ({ page }) => {
    await selectExample(page, "person-with-defs");
    await page.getByRole("tab", { name: "JSON" }).click();
    await page.getByRole("tab", { name: "Daten" }).click();

    const editor = page.locator("#app-panel-json .cm-content");
    await expect(editor).toHaveAttribute("contenteditable", "true");

    await editor.click();
    await page.keyboard.press("Control+A");
    await page.keyboard.press("Backspace");
    await page.keyboard.insertText('{"name":"JSON-Edit"}');
    await expect
      .poll(async () => (await readFormOutput(page)).name)
      .toBe("JSON-Edit");

    await editor.click();
    await page.keyboard.press("Control+A");
    await page.keyboard.press("Backspace");
    await page.keyboard.insertText('{"name":');
    await expect.poll(async () => (await readFormOutput(page)).name).toBe("JSON-Edit");
  });
});
