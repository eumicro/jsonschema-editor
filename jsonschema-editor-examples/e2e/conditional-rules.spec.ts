import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Locator, type Page } from "@playwright/test";
import { openEditorMode, openFormMode, selectExample } from "./helpers";

function fieldByLabel(root: Page | Locator, label: RegExp) {
  return root.locator(".jse-field").filter({ hasText: label });
}

test.describe("Bedingte Regeln", () => {
  test("Formular übernimmt bedingte Pflichtfelder und Auswahlwerte", async ({ page }) => {
    await selectExample(page, "conditional-rules");
    await openFormMode(page);

    const company = fieldByLabel(page, /Firma/);
    const payment = fieldByLabel(page, /Zahlungsart/).locator("select");
    await expect(company.locator(".jse-field__required")).toHaveCount(0);
    await expect(payment.locator("option")).toHaveText(["card", "paypal"]);

    await fieldByLabel(page, /Kundentyp/).locator("select").selectOption("business");
    await expect(company.locator(".jse-field__required")).toHaveCount(1);
    await expect(payment.locator("option")).toHaveText(["card", "paypal", "invoice"]);

    const input = company.locator("input");
    await input.fill("x");
    await input.fill("");
    await input.blur();
    await expect(company.locator(".jse-field__error")).toContainText("Pflichtfeld");
  });

  test("Regelarbeitsplatz zeigt, bearbeitet und prüft Regeln", async ({ page }) => {
    await selectExample(page, "conditional-rules");
    await openEditorMode(page);
    await expect(page.locator(".jse-tree-node__row .jse-badge").first()).toContainText("2");

    await page.getByRole("tab", { name: "Regeln" }).click();
    const workbench = page.locator(".jse-rule-workbench");
    await expect(workbench.locator(".jse-rule-list .jse-rule-item")).toHaveCount(2);
    await expect(workbench.locator(".jse-condition-row")).toHaveCount(1);
    await expect(workbench.locator(".jse-rule-editor").getByLabel("Name", { exact: true })).toHaveValue("Business customer");
    await expect(workbench.locator(".jse-rule-list")).toContainText("Business customer");

    const editor = workbench.locator(".jse-rule-editor");
    await editor.getByLabel("Name", { exact: true }).fill("Firmenkunde");
    await expect(workbench.locator(".jse-rule-list")).toContainText("Firmenkunde");

    await workbench.getByRole("button", { name: "Regel hinzufügen" }).click();
    await editor.getByLabel("Name", { exact: true }).fill("Neue Regel");
    await expect(workbench.locator(".jse-rule-list .jse-rule-item")).toHaveCount(3);

    await editor.getByRole("button", { name: /Eigenschaft wählen/ }).first().click();
    await editor.locator(".jse-property-item").filter({ hasText: "Titel" }).click();
    await expect(editor.getByRole("button", { name: "Eigenschaft wählen: Titel" })).toBeVisible();

    await workbench.getByRole("button", { name: "Neue Regel löschen" }).click();
    await expect(workbench.locator(".jse-rule-list .jse-rule-item")).toHaveCount(2);

    const results = await new AxeBuilder({ page }).include(".jse-rule-workbench").analyze();
    const serious = results.violations.filter((item) => item.impact === "serious" || item.impact === "critical");
    expect(serious, JSON.stringify(serious, null, 2)).toEqual([]);
  });

  test("Attributbereich führt zu den Regeln eines Felds", async ({ page }) => {
    await selectExample(page, "conditional-rules");
    await openEditorMode(page);
    await page.getByRole("button", { name: "Attribute von company bearbeiten" }).click();
    const group = page.locator(".jse-rule-attributes");
    await expect(group).toContainText("Business customer");
    await group.getByRole("button", { name: "Business customer öffnen" }).click();
    await expect(page.locator(".jse-rule-editor").getByLabel("Name", { exact: true })).toHaveValue("Business customer");
  });

  test("G37-Regeln werden strukturiert angezeigt", async ({ page }) => {
    await selectExample(page, "occupational-health-g37");
    await openEditorMode(page);
    await page.getByRole("tab", { name: "Regeln" }).click();
    const workbench = page.locator(".jse-rule-workbench");
    await expect(workbench.locator(".jse-rule-list .jse-rule-item")).toHaveCount(1);
    await expect(workbench.locator(".jse-condition-row")).toHaveCount(1);
  });

  test("Leasingantrag passt Vertragsregeln an den Kundentyp an", async ({ page }) => {
    await selectExample(page, "leasing-application");
    await openFormMode(page);

    const company = fieldByLabel(page, /^Firma/);
    const category = fieldByLabel(page, /^Fahrzeugkategorie/).locator("select");
    const payment = fieldByLabel(page, /^Zahlungsweise/).locator("select");
    await expect(company.locator(".jse-field__required")).toHaveCount(1);
    await expect(payment.locator("option")).toHaveText(["SEPA-Lastschrift", "Überweisung auf Rechnung"]);

    await fieldByLabel(page, /^Kundentyp/).locator("select").selectOption("Privatkunde");
    await expect(company.locator(".jse-field__required")).toHaveCount(0);
    await expect(fieldByLabel(page, /^Monatliches Nettoeinkommen/).locator(".jse-field__required")).toHaveCount(1);
    await expect(category.locator("option")).toHaveText(["Pkw", "Kombi", "SUV"]);
    await expect(payment.locator("option")).toHaveText(["SEPA-Lastschrift", "Kreditkarte"]);

    await fieldByLabel(page, /^Zustand/).locator("select").selectOption("Gebrauchtwagen");
    await expect(fieldByLabel(page, /^Laufzeit/).locator("select option")).toHaveText(["12", "24", "36"]);

    await openEditorMode(page);
    await page.getByRole("tab", { name: "Regeln" }).click();
    await expect(page.locator(".jse-rule-list .jse-rule-item")).toHaveCount(8);
  });
});
