import { expect, test } from "@playwright/test";
import { openFormMode, readFormOutput, selectExample } from "./helpers";

const STEP_COUNT = 8;

async function goToStep(page: import("@playwright/test").Page, stepIndex: number) {
  for (let i = 0; i < stepIndex; i++) {
    await page.getByRole("button", { name: "Weiter" }).click();
  }
}

test.describe("G37 Arbeitsmedizin", () => {
  test.beforeEach(async ({ page }) => {
    await selectExample(page, "occupational-health-g37");
    await openFormMode(page);
  });

  test("lädt Stepper mit acht Schritten und Default-Daten", async ({ page }) => {
    await expect(page.locator(".jse-stepper")).toBeVisible();
    await expect(page.locator(".jse-stepper__step-indicator")).toHaveCount(STEP_COUNT);
    await expect(page.locator(".jse-stepper__step-indicator--active")).toContainText("Aufnahme");
    for (const label of [
      "Aufnahme",
      "Vorgeschichte",
      "Anamnese",
      "Untersuchung",
      "Beurteilung",
      "Beratung",
      "Mitteilung",
      "Attest",
    ]) {
      await expect(page.locator(".jse-stepper__step-label", { hasText: label })).toBeVisible();
    }

    await page.getByRole("button", { name: "Weiter" }).focus();
    await page.keyboard.press("Enter");
    await expect(page.locator(".jse-stepper__step-indicator--active")).toContainText("Vorgeschichte");
    await page.getByRole("button", { name: "Zurück" }).focus();
    await page.keyboard.press("Enter");
    await expect(page.locator(".jse-stepper__step-indicator--active")).toContainText("Aufnahme");

    await expect(page.locator(".jse-field").filter({ hasText: /^Nachname/ })).toBeVisible();

    const output = await readFormOutput(page);
    expect(output.aktenzeichen).toBe("G37-2026-0042");
    expect(output.untersuchter).toMatchObject({
      nachname: "Krämer",
      vorname: "Sabine",
    });
    expect(output.vorgeschichte).toMatchObject({
      fruehereVorsorge: true,
      einwilligungDatenverarbeitung: true,
    });
    expect(output.programm).toMatchObject({ art: "erst" });
    expect(output.beurteilung).toMatchObject({ ergebnis: "empfehlungen" });
    expect(output.beratung).toMatchObject({ durchgefuehrt: true });
    expect(output.mitteilungArbeitgeber).toMatchObject({ bedenkenKategorie: "keine_bedenken" });
    const arbeitgeber = output.arbeitgeber as Record<string, unknown>;
    expect(arbeitgeber.betriebsgelaende).toMatchObject({
      type: "GeometryCollection",
      geometries: [{ type: "Polygon" }],
    });
  });

  test("Aufnahme: Betriebsgelände rendert Karte", async ({ page }) => {
    await expect(page.getByText("Betriebsgelände (Karte)")).toBeVisible();
    await expect(page.locator(".jse-geometry-map")).toBeVisible();
    await expect(page.getByRole("button", { name: "Bearbeiten", exact: true })).toBeVisible();
    await expect(page.getByRole("button", { name: "Löschen" })).toBeVisible();

    const output = await readFormOutput(page);
    const gelaende = (output.arbeitgeber as Record<string, unknown>).betriebsgelaende as Record<
      string,
      unknown
    >;
    expect(gelaende.type).toBe("GeometryCollection");
    expect(Array.isArray(gelaende.geometries)).toBe(true);
    expect((gelaende.geometries as unknown[]).length).toBeGreaterThan(0);
  });

  test("Aufnahme: Betriebsgelände lässt sich löschen", async ({ page }) => {
    const map = page.locator(".jse-geometry-map.leaflet-container");
    await expect(map).toBeVisible();

    await page.getByRole("button", { name: "Löschen" }).click();
    await expect(map.locator("path.leaflet-interactive, .leaflet-interactive").first()).toBeVisible();
    await map.locator("path.leaflet-interactive, .leaflet-interactive").first().click({ force: true });

    await expect
      .poll(async () => {
        const output = await readFormOutput(page);
        const gelaende = (output.arbeitgeber as Record<string, unknown>).betriebsgelaende as Record<
          string,
          unknown
        >;
        return (gelaende.geometries as unknown[]).length;
      })
      .toBe(0);
  });

  test("Vorgeschichte: Einwilligungen und frühere Vorsorge", async ({ page }) => {
    await goToStep(page, 1);
    await expect(page.locator(".jse-stepper__step-indicator--active")).toContainText("Vorgeschichte");
    await expect(page.getByText("Frühere G37-/Bildschirmvorsorge durchgeführt")).toBeVisible();
    await expect(page.getByText("Einwilligung zur Verarbeitung der Untersuchungsdaten")).toBeVisible();
  });

  test("Anamnese: Categorization-Tabs und Untersuchungsschritt", async ({ page }) => {
    await goToStep(page, 2);
    await expect(page.getByRole("tab", { name: "Allgemein" })).toBeVisible();
    await expect(page.getByRole("tab", { name: "Arbeitsplatz" })).toBeVisible();
    await page.getByRole("tab", { name: "Arbeitsplatz" }).click();
    await expect(page.getByText("Arbeitseinweisung / Einweisung am Bildschirmplatz erfolgt")).toBeVisible();
    await page.getByRole("tab", { name: "Arbeitsplatz" }).press("ArrowLeft");
    await expect(page.getByRole("tab", { name: "Allgemein", selected: true })).toBeVisible();
    await expect(page.getByRole("tab", { name: "Allgemein" })).toBeFocused();

    await expect(page.getByRole("combobox", { name: "Art der Sehhilfe" })).toBeVisible();
    await page.getByRole("checkbox", { name: "Sehhilfe vorhanden" }).uncheck();
    await expect(page.getByRole("combobox", { name: "Art der Sehhilfe" })).toHaveCount(0);
    await page.getByRole("checkbox", { name: "Sehhilfe vorhanden" }).check();
    await expect(page.getByRole("combobox", { name: "Art der Sehhilfe" })).toBeVisible();

    await goToStep(page, 1);
    await expect(page.locator(".jse-stepper__step-indicator--active")).toContainText("Untersuchung");
    await expect(
      page.getByRole("group", { name: "Erst- / Nach- / Ergänzungsuntersuchung" }).getByText("Typ"),
    ).toBeVisible();

    await goToStep(page, 4);
    await expect(page.locator(".jse-stepper__step-indicator--active")).toContainText("Attest");
    const output = await readFormOutput(page);
    expect(output.attest).toMatchObject({
      arztName: "Dr. med. Julia Hoffmann",
      unterschriftErteilt: true,
    });
  });

  test("Beratung und Mitteilung: G37-Abschnitte sichtbar", async ({ page }) => {
    await goToStep(page, 5);
    await expect(page.locator(".jse-stepper__step-indicator--active")).toContainText("Beratung");
    await expect(page.getByText("Beratung durchgeführt")).toBeVisible();

    await page.getByRole("button", { name: "Weiter" }).click();
    await expect(page.locator(".jse-stepper__step-indicator--active")).toContainText("Mitteilung");
    await expect(page.getByText("Beurteilungskategorie")).toBeVisible();
  });

  test("Programm oneOf: Wechsel zu Ergänzungsuntersuchung zeigt Detailblock", async ({ page }) => {
    await goToStep(page, 3);

    const programSelect = page
      .getByRole("group", { name: "Erst- / Nach- / Ergänzungsuntersuchung" })
      .locator("select.jse-field__input")
      .first();
    await programSelect.selectOption({ label: "Supplementary examination" });

    await expect
      .poll(async () => {
        const output = await readFormOutput(page);
        return (output.programm as Record<string, unknown>).art;
      })
      .toBe("ergaenzung");

    await expect(
      page.getByRole("group", { name: "Supplementary examination (eye diagnostic)" }),
    ).toBeVisible();
    await expect(
      page.getByRole("combobox", { name: "Reason for the additional examination" }),
    ).toHaveValue("");

    const output = await readFormOutput(page);
    const programm = output.programm as Record<string, unknown>;
    expect(programm.art).toBe("ergaenzung");
    expect(programm).toHaveProperty("siebtest");
    expect(programm).not.toHaveProperty("ausloeser");
    expect(programm).not.toHaveProperty("detailuntersuchung");

    await page.getByRole("spinbutton", { name: "Distance visual acuity corrected" }).fill("1.2");
    await expect
      .poll(async () => {
        const next = await readFormOutput(page);
        const detail = (next.programm as Record<string, unknown>).detailuntersuchung as
          | Record<string, unknown>
          | undefined;
        const refraction = detail?.refraktion as Record<string, unknown> | undefined;
        return refraction?.ferneKorrigiert;
      })
      .toBe(1.2);
  });

  test("Stepper startet nach Formularwechsel wieder beim ersten Schritt", async ({ page }) => {
    await page.getByRole("button", { name: "3. Anamnese" }).click();
    await expect(page.locator(".jse-stepper__step-indicator--active")).toContainText("Anamnese");
    await page.getByRole("link", { name: /Schadensmeldung/ }).click();
    await expect(page.locator(".app__scenario-title")).toHaveText("Schadensmeldung");
    await expect(page.locator(".jse-stepper__step-indicator--active")).toContainText("Vorgang");
  });

  test("Untersuchung: Siebtest rendert verschachtelte Felder, kein [object Object]", async ({ page }) => {
    await goToStep(page, 3);

    await expect(page.locator(".jse-stepper__panel")).not.toContainText("[object Object]");
    // Nested $defs titles fall back to schema.title (EN) when no message key exists.
    await expect(page.getByText("Distance visual acuity")).toBeVisible();
    await expect(page.getByText("Visual acuity near (workplace-related)")).toBeVisible();
    await expect(page.getByText("Result of the screening test (G37 assessment scheme)")).toBeVisible();
    await expect(page.locator(".jse-stepper__panel .jse-field")).not.toHaveCount(3);
  });
});
