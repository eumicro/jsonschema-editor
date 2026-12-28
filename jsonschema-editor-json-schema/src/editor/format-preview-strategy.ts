export interface FormatPreview {
  /** CSS color rendered as a swatch next to a combobox entry. */
  color: string;
}

export interface FormatPreviewStrategy {
  readonly id: string;
  readonly priority: number;
  matches(value: string): boolean;
  preview(value: string): FormatPreview | null;
}

const HEX_COLOR = /^#(?:[0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i;

function expandHex(value: string): string {
  const raw = value.slice(1);
  if (raw.length === 3) {
    return `#${raw[0]}${raw[0]}${raw[1]}${raw[1]}${raw[2]}${raw[2]}`.toLowerCase();
  }
  return `#${raw.slice(0, 6)}`.toLowerCase();
}

/** Preview for hex color values typed or listed in the format combobox. */
export class ColorFormatPreviewStrategy implements FormatPreviewStrategy {
  readonly id = "color";
  readonly priority = 20;

  matches(value: string): boolean {
    return HEX_COLOR.test(value.trim());
  }

  preview(value: string): FormatPreview | null {
    const trimmed = value.trim();
    if (!this.matches(trimmed)) return null;
    return { color: expandHex(trimmed) };
  }
}

/** IBAN format entries have no color swatch. */
export class IbanFormatPreviewStrategy implements FormatPreviewStrategy {
  readonly id = "iban";
  readonly priority = 10;

  matches(value: string): boolean {
    return value.trim().toLowerCase() === "iban";
  }

  preview(_value: string): FormatPreview | null {
    return null;
  }
}

export class FormatPreviewStrategyRegistry {
  private strategies: FormatPreviewStrategy[] = [];

  register(strategy: FormatPreviewStrategy): this {
    this.strategies = this.strategies.filter((entry) => entry.id !== strategy.id);
    this.strategies.push(strategy);
    return this;
  }

  resolve(value: string): FormatPreviewStrategy | null {
    const matches = this.strategies
      .filter((strategy) => strategy.matches(value))
      .sort((a, b) => b.priority - a.priority);
    return matches[0] ?? null;
  }

  preview(value: string): FormatPreview | null {
    return this.resolve(value)?.preview(value) ?? null;
  }
}

export const globalFormatPreviewStrategyRegistry = new FormatPreviewStrategyRegistry();

let builtinsLoaded = false;

export function loadBuiltInFormatPreviewStrategies(): void {
  if (builtinsLoaded) return;
  builtinsLoaded = true;
  globalFormatPreviewStrategyRegistry
    .register(new ColorFormatPreviewStrategy())
    .register(new IbanFormatPreviewStrategy());
}

export function registerFormatPreviewStrategy(strategy: FormatPreviewStrategy): void {
  loadBuiltInFormatPreviewStrategies();
  globalFormatPreviewStrategyRegistry.register(strategy);
}

export function resolveFormatPreview(value: string): FormatPreview | null {
  loadBuiltInFormatPreviewStrategies();
  return globalFormatPreviewStrategyRegistry.preview(value);
}
