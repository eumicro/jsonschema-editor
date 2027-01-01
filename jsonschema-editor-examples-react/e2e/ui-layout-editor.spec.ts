import { expect, test } from "@playwright/test";
import { openEditorMode, selectExample } from "./helpers";

test.describe("UI-Schema Layout-Editor", () => {
  test.beforeEach(async ({ page }) => {
    await selectExample(page, "person-with-defs");
    await openEditorMode(page);
    await page.getByRole("tab", { name: "Schema-UI" }).click();
  });

  test("zeigt Layout-Editor als Standardansicht", async ({ page }) => {
    await expect(page.getByRole("tab", { name: "Layout-Editor", selected: true })).toBeVisible();
    await expect(page.locator(".jse-layout-editor")).toBeVisible();
    await expect(page.locator(".jse-layout-block").first()).toBeVisible();
    const title = page.locator(".jse-layout-block__title").first();
    await expect(title).toHaveCSS("border-top-width", "0px");
    await expect(title).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
    await expect(page.getByTestId("ui-add-toolbar")).toBeVisible();
    await expect(page.getByRole("button", { name: "+ VerticalLayout" })).toBeVisible();
  });

  test("Palette liegt unter dem Layout-Editor", async ({ page }) => {
    const panel = page.locator("#jse-editor-ui");
    const layoutBox = await panel.locator(".jse-layout-editor").boundingBox();
    const toolbarBox = await panel.getByTestId("ui-add-toolbar").boundingBox();
    expect(layoutBox).toBeTruthy();
    expect(toolbarBox).toBeTruthy();
    expect(toolbarBox!.y).toBeGreaterThan(layoutBox!.y);
  });

  test("fügt VerticalLayout per Palette-Drag hinzu", async ({ page }) => {
    const panel = page.locator("#jse-editor-ui");
    const before = await panel.locator(".jse-layout-block--vertical").count();
    const detailBefore = await panel.locator('[data-ui-path="0.detail"]').count();
    const chip = panel.getByTestId("ui-add-toolbar").getByRole("button", { name: "+ VerticalLayout" });
    const dropTarget = panel.locator(".jse-layout-editor__stack").first();
    await chip.dragTo(dropTarget);
    // The drop lands on the Person control. Its detail layout becomes visible and counts as a vertical block.
    const detailCreated = (await panel.locator('[data-ui-path="0.detail"]').count()) - detailBefore;
    await expect(panel.locator('[data-ui-path="0.detail.0"].jse-layout-block--vertical')).toHaveCount(1);
    await expect(panel.locator(".jse-layout-block--vertical")).toHaveCount(before + 1 + detailCreated);
  });

  test("fügt VerticalLayout per Palette-Klick hinzu", async ({ page }) => {
    const panel = page.locator("#jse-editor-ui");
    const before = await panel.locator(".jse-layout-block--vertical").count();
    await panel.getByTestId("ui-add-toolbar").getByRole("button", { name: "+ VerticalLayout" }).click();
    await expect(panel.locator(".jse-layout-block--vertical")).toHaveCount(before + 1);
  });

  test("fügt VerticalLayout per Palette-Tastatur hinzu", async ({ page }) => {
    const panel = page.locator("#jse-editor-ui");
    const before = await panel.locator(".jse-layout-block--vertical").count();
    const chip = panel.getByTestId("ui-add-toolbar").getByRole("button", { name: "+ VerticalLayout" });
    await chip.focus();
    await chip.press("Enter");
    await expect(panel.locator(".jse-layout-block--vertical")).toHaveCount(before + 1);
  });

  test("wechselt zwischen Layout-Editor und Baumansicht", async ({ page }) => {
    await page.getByRole("tab", { name: "Baumansicht" }).click();
    await expect(page.getByRole("tree", { name: "UI-Struktur" })).toBeVisible();

    await page.getByRole("tab", { name: "Layout-Editor" }).click();
    await expect(page.locator("#jse-editor-ui .jse-layout-editor")).toBeVisible();
  });

  test("Drag & Drop zeigt Drag-Handle an verschiebbaren Elementen", async ({ page }) => {
    const panel = page.locator("#jse-editor-ui");
    await expect(panel.locator(".jse-layout-block__drag-handle").first()).toBeVisible();
  });

  test("G37: Group-Palette und Drag-Handle anzeigen", async ({ page }) => {
    await selectExample(page, "occupational-health-g37");
    await openEditorMode(page);
    await page.getByRole("tab", { name: "Schema-UI" }).click();

    const panel = page.locator("#jse-editor-ui");
    // Layout editor shows the UI-schema `label` (EN), not the locale message.
    const groupBlock = panel.locator(".jse-layout-block--group").filter({ hasText: "Examined person" });
    await groupBlock.scrollIntoViewIfNeeded();
    const groupStack = groupBlock.locator(":scope > .jse-layout-editor__stack");

    const groupTitle = groupBlock.locator(":scope > .jse-layout-block__header .jse-layout-block__title");
    await groupTitle.click();
    const chip = panel.getByTestId("ui-add-toolbar").getByRole("button", { name: "+ VerticalLayout" });
    await expect(chip).toBeEnabled();

    const nachname = groupStack.locator(".jse-layout-block--control").filter({ hasText: "nachname" });
    await expect(nachname.locator(".jse-layout-block__drag-handle")).toBeVisible();
  });

  test("Array-Control zeigt options.detail im Layout-Editor", async ({ page }) => {
    await selectExample(page, "array-list-qa");
    await openEditorMode(page);
    await page.getByRole("tab", { name: "Schema-UI" }).click();

    const panel = page.locator("#jse-editor-ui");
    const arrayControl = panel.locator(".jse-layout-block--control").filter({ hasText: "positionen" });
    await expect(arrayControl).toBeVisible();
    await expect(arrayControl.getByText("options.detail")).toBeVisible();
    await expect(arrayControl.locator(".jse-layout-editor__stack--detail")).toBeVisible();
    await expect(
      arrayControl.locator(".jse-layout-block--control").filter({ hasText: "bezeichnung" }),
    ).toBeVisible();
  });

  test("UI-Dialog öffnet zentriert und merkt die letzte Position", async ({ page }) => {
    await page.getByRole("button", { name: "Person bearbeiten" }).click();
    const panel = page.getByRole("dialog", { name: "UI – Person" });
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

    await page.getByRole("button", { name: "Person bearbeiten" }).click();
    await expect(panel).toBeVisible();
    const restored = await panel.boundingBox();
    expect(restored).toBeTruthy();
    expect(Math.abs(restored!.x - dragged!.x)).toBeLessThan(4);
    expect(Math.abs(restored!.y - dragged!.y)).toBeLessThan(4);
  });

  test("G37: am Stepper-Root sind unverträgliche Palette-Chips ausgegraut", async ({ page }) => {
    await selectExample(page, "occupational-health-g37");
    await openEditorMode(page);
    await page.getByRole("tab", { name: "Schema-UI" }).click();

    const toolbar = page.locator("#jse-editor-ui").getByTestId("ui-add-toolbar");
    await expect(toolbar.getByRole("button", { name: "+ Step", exact: true })).toBeEnabled();
    await expect(toolbar.getByRole("button", { name: "+ VerticalLayout" })).toBeDisabled();
    await expect(toolbar.getByRole("button", { name: "+ Control" })).toBeDisabled();
  });
});
