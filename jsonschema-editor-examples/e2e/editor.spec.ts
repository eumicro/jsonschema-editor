import { expect, test } from "@playwright/test";
import { openEditorMode, selectExample } from "./helpers";

test.describe("Form-Editor", () => {
  test.beforeEach(async ({ page }) => {
    await selectExample(page, "person-with-defs");
    await openEditorMode(page);
  });

  test("zeigt $defs mit Mensch und Maschine", async ({ page }) => {
    await expect(page.getByRole("button", { name: "Definition hinzufügen" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Mensch löschen" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Maschine löschen" })).toBeVisible();
    await expect(page.getByRole("button", { name: "oneOf[0] löschen" })).toBeVisible();
  });

  test("oneOf-Zweig löschen", async ({ page }) => {
    await page.getByRole("button", { name: "oneOf[1] löschen" }).click();
    await expect(page.getByRole("button", { name: "oneOf[1] löschen" })).toHaveCount(0);
    await expect(page.getByRole("button", { name: "oneOf[0] löschen" })).toBeVisible();
  });

  test("Attribute-Dialog für Definition", async ({ page }) => {
    await page.getByRole("button", { name: "Attribute von Mensch bearbeiten" }).click();

    const panel = page.getByRole("dialog", { name: /Attribute – Mensch/ });
    await expect(panel).toBeVisible();
    await expect(panel.getByPlaceholder("z. B. Person")).toHaveValue("Mensch");
    await expect(panel.getByRole("textbox").nth(1)).toHaveValue("Person");

    await page.getByRole("button", { name: "Schließen" }).click();
    await expect(panel).toHaveCount(0);
  });

  test("Array-Items-Typ aus vorhandener Definition wählen", async ({ page }) => {
    await page.getByRole("button", { name: "Ausklappen", exact: true }).first().click();
    const menschDef = page.getByRole("treeitem", { name: /object Mensch/ });
    await menschDef.getByRole("button", { name: "Element zu Mensch hinzufügen" }).click();

    const addDialog = page.getByRole("dialog", { name: "Element hinzufügen" });
    await addDialog.getByPlaceholder("z. B. name").fill("freunde");
    await addDialog.getByRole("button", { name: "+ array", exact: true }).click();
    await expect(addDialog).toHaveCount(0);

    await menschDef.getByRole("button", { name: "Element zu freunde hinzufügen" }).click();
    const itemsDialog = page.getByRole("dialog", { name: "Element hinzufügen" });
    await expect(itemsDialog).toBeVisible();
    await expect(itemsDialog.getByText("Definitionen:")).toBeVisible();
    await itemsDialog.locator("select").selectOption("Mensch");
    await itemsDialog.getByRole("button", { name: "+ $ref als Items" }).click();
    await expect(itemsDialog).toHaveCount(0);

    await page.getByRole("button", { name: "Attribute von items bearbeiten" }).click();
    const attrs = page.getByRole("dialog", { name: /Attribute – items/ });
    await expect(attrs).toBeVisible();
    await expect(attrs.getByLabel("Referenz ($ref)")).toHaveValue("Mensch");
    await page.getByRole("button", { name: "Schließen" }).click();
  });

  test("mehrfach verwendete Definition: UI-Schema und Formular bleiben nutzbar", async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));

    await selectExample(page, "format-examples");
    await openEditorMode(page);

    await page.getByRole("button", { name: "Definition hinzufügen" }).click();
    let dialog = page.getByRole("dialog", { name: "Element hinzufügen" });
    await dialog.getByPlaceholder("z. B. Person").fill("Address");
    await dialog.getByRole("button", { name: "+ object", exact: true }).click();
    for (const field of ["street", "city"]) {
      await page.getByRole("button", { name: "Element zu Address hinzufügen" }).click();
      dialog = page.getByRole("dialog", { name: "Element hinzufügen" });
      await dialog.getByPlaceholder("z. B. name").fill(field);
      await dialog.getByRole("button", { name: "+ string", exact: true }).click();
    }

    await page.getByRole("button", { name: "Element zu Format examples hinzufügen" }).click();
    dialog = page.getByRole("dialog", { name: "Element hinzufügen" });
    await dialog.getByPlaceholder("z. B. name").fill("home");
    await dialog.locator("select").selectOption("Address");
    await dialog.getByRole("button", { name: "+ $ref als Property" }).click();

    await page.getByRole("button", { name: "Element zu Format examples hinzufügen" }).click();
    dialog = page.getByRole("dialog", { name: "Element hinzufügen" });
    await dialog.getByPlaceholder("z. B. name").fill("office");
    await dialog.locator("select").selectOption("Address");
    await dialog.getByRole("button", { name: "+ $ref als Property" }).click();

    await page.getByRole("button", { name: "Element zu Format examples hinzufügen" }).click();
    dialog = page.getByRole("dialog", { name: "Element hinzufügen" });
    await dialog.getByPlaceholder("z. B. name").fill("homes");
    await dialog.getByRole("button", { name: "+ array", exact: true }).click();
    await page.getByRole("button", { name: "Element zu homes hinzufügen" }).click();
    dialog = page.getByRole("dialog", { name: "Element hinzufügen" });
    await dialog.locator("select").selectOption("Address");
    await dialog.getByRole("button", { name: "+ $ref als Items" }).click();

    await page.getByRole("tab", { name: "Schema-UI" }).click();
    await expect(page.locator(".jse-layout-editor")).toBeVisible();
    await expect(page.locator(".jse-layout-editor")).toContainText("home");
    await expect(page.locator(".jse-layout-editor")).toContainText("office");

    await page.getByRole("tab", { name: "Formular testen" }).click();
    await expect(page.locator(".jse-form")).toContainText("street");
    await expect(page.locator(".jse-form")).toContainText("city");
    await page.getByRole("button", { name: "Eintrag hinzufügen" }).click();
    await expect(page.locator(".jse-array-item")).toHaveCount(1);
    await expect(page.locator(".jse-array-item")).toContainText("street");
    await expect(page.locator(".jse-array-item")).toContainText("city");
    await expect(page.locator(".jse-array-item .jse-array-item__title-input")).toHaveCount(0);
    expect(errors).toEqual([]);
  });

  test("oneOf-$ref-Knoten auswählbar ohne Fehler", async ({ page }) => {
    await page.getByRole("button", { name: "Attribute von oneOf[0] bearbeiten" }).click();
    await expect(page.locator(".jse-floating-panel")).toBeVisible();
    await page.getByRole("button", { name: "Schließen" }).click();
  });

  test("Attribute-Dialog: schnelles Navigieren ohne Konsolenfehler", async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));

    await page.getByRole("button", { name: "Ausklappen", exact: true }).first().click();
    await page.getByRole("button", { name: "Attribute von oneOf[0] bearbeiten" }).click();
    await expect(page.locator(".jse-floating-panel")).toBeVisible();
    await page.getByRole("button", { name: "Schließen" }).click();

    await page.getByRole("button", { name: "Attribute von oneOf[1] bearbeiten" }).click();
    await expect(page.locator(".jse-floating-panel")).toBeVisible();
    await page.getByRole("button", { name: "Schließen" }).click();

    await page.getByRole("button", { name: "Attribute von Mensch bearbeiten" }).click();
    await expect(page.locator(".jse-floating-panel")).toBeVisible();
    await page.getByRole("button", { name: "Schließen" }).click();

    expect(errors).toEqual([]);
  });

  test("Attribute-Dialog öffnet zentriert und merkt die letzte Position", async ({ page }) => {
    await page.getByRole("button", { name: "Attribute von Mensch bearbeiten" }).click();
    const panel = page.getByRole("dialog", { name: /Attribute – Mensch/ });
    await expect(panel).toBeVisible();

    const viewport = page.viewportSize();
    const opened = await panel.boundingBox();
    expect(viewport).toBeTruthy();
    expect(opened).toBeTruthy();
    expect(Math.abs(opened!.x + opened!.width / 2 - viewport!.width / 2)).toBeLessThan(24);
    expect(Math.abs(opened!.y + opened!.height / 2 - viewport!.height / 2)).toBeLessThan(24);

    const header = panel.locator(".jse-floating-panel__header");
    const headerBox = await header.boundingBox();
    expect(headerBox).toBeTruthy();
    await page.mouse.move(headerBox!.x + 24, headerBox!.y + 12);
    await page.mouse.down();
    await page.mouse.move(headerBox!.x + 24 - 160, headerBox!.y + 12 + 70, { steps: 8 });
    await page.mouse.up();

    const dragged = await panel.boundingBox();
    expect(dragged).toBeTruthy();
    expect(Math.abs(dragged!.x - opened!.x)).toBeGreaterThan(40);

    await page.getByRole("button", { name: "Schließen" }).click();
    await expect(panel).toHaveCount(0);

    await page.getByRole("button", { name: "Attribute von Mensch bearbeiten" }).click();
    await expect(panel).toBeVisible();
    const restored = await panel.boundingBox();
    expect(restored).toBeTruthy();
    expect(Math.abs(restored!.x - dragged!.x)).toBeLessThan(4);
    expect(Math.abs(restored!.y - dragged!.y)).toBeLessThan(4);
  });
});
