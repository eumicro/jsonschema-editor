import { describe, expect, it } from "vitest";
import { formatIsoDateForLocale, formatIsoDateTimeForLocale } from "./date-locale.js";

describe("formatIsoDateForLocale", () => {
  it("formats German dates as day.month.year", () => {
    expect(formatIsoDateForLocale("2026-06-12", "de")).toBe("12.06.2026");
  });

  it("formats US English dates as month/day/year", () => {
    expect(formatIsoDateForLocale("2026-06-12", "en-US")).toBe("06/12/2026");
  });

  it("leaves non-ISO values unchanged", () => {
    expect(formatIsoDateForLocale("12.06.2026", "de")).toBe("12.06.2026");
  });
});

describe("formatIsoDateTimeForLocale", () => {
  it("includes the time in the locale format", () => {
    expect(formatIsoDateTimeForLocale("2026-06-12T14:30", "de")).toContain("12.06.2026");
    expect(formatIsoDateTimeForLocale("2026-06-12T14:30", "de")).toMatch(/14:30/);
  });

  it("leaves non-ISO values unchanged", () => {
    expect(formatIsoDateTimeForLocale("noon", "de")).toBe("noon");
  });
});
