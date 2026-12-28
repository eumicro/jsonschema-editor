import type { FormatPlugin } from "@jsonschema-editor/json-schema";

/**
 * IBAN check according to ISO 13616 / ISO 7064 MOD 97-10.
 * Spaces are removed first. Length must be 15–34, country code two letters,
 * check digits two digits other than 00 or 01, remainder 1.
 */
export function validateIban(value: unknown): boolean {
  if (typeof value !== "string") return false;
  const iban = value.replace(/\s+/g, "").toUpperCase();
  if (iban.length < 15 || iban.length > 34) return false;
  if (!/^[A-Z]{2}[0-9]{2}[A-Z0-9]+$/.test(iban)) return false;
  const checkDigits = iban.slice(2, 4);
  if (checkDigits === "00" || checkDigits === "01") return false;

  const rearranged = iban.slice(4) + iban.slice(0, 4);
  let remainder = 0;
  for (const char of rearranged) {
    const chunk = char >= "A" && char <= "Z" ? String(char.charCodeAt(0) - 55) : char;
    for (const digit of chunk) {
      remainder = (remainder * 10 + Number(digit)) % 97;
    }
  }
  return remainder === 1;
}

export const ibanFormatPlugin: FormatPlugin = {
  name: "iban",
  label: "IBAN",
  validate: validateIban,
  source: "iban-format",
};
