import { JSON_SCHEMA_FORMAT_OPTIONS } from "./keyword-strategies/format-keyword-strategy.js";
import type { FormatFormPresentation, FormatPlugin } from "./format-plugin.js";

const plugins = new Map<string, FormatPlugin>();
let builtinsLoaded = false;

/** Form widgets for formats the generated string field already renders specially. */
const FORMAT_FORM_PRESENTATION = new Map<string, FormatFormPresentation>([
  ["date", { inputType: "date" }],
  ["date-time", { inputType: "datetime-local" }],
  ["color", { inputType: "text", formControl: "color" }],
]);

const DEFAULT_FORMAT_FORM_PRESENTATION: FormatFormPresentation = { inputType: "text" };

function builtinPlugin(name: string): FormatPlugin {
  const presentation = FORMAT_FORM_PRESENTATION.get(name);
  return presentation ? { name, ...presentation } : { name };
}

function ensureBuiltins(): void {
  if (builtinsLoaded) return;
  builtinsLoaded = true;
  for (const name of JSON_SCHEMA_FORMAT_OPTIONS) {
    if (!plugins.has(name)) {
      plugins.set(name, builtinPlugin(name));
    }
  }
}

export function registerFormatPlugin(plugin: FormatPlugin): void {
  ensureBuiltins();
  plugins.set(plugin.name, plugin);
}

export function unregisterFormatPlugin(name: string): boolean {
  ensureBuiltins();
  if ((JSON_SCHEMA_FORMAT_OPTIONS as readonly string[]).includes(name)) {
    plugins.set(name, builtinPlugin(name));
    return true;
  }
  return plugins.delete(name);
}

export function unregisterFormatPluginsBySource(source: string): void {
  ensureBuiltins();
  for (const [name, plugin] of plugins) {
    if (plugin.source === source) unregisterFormatPlugin(name);
  }
}

export function getFormatPlugin(name: string): FormatPlugin | undefined {
  ensureBuiltins();
  return plugins.get(name);
}

export function listFormatPlugins(): readonly FormatPlugin[] {
  ensureBuiltins();
  return [...plugins.values()];
}

export function loadBuiltInFormatPlugins(): void {
  ensureBuiltins();
}

/**
 * Form presentation for a schema format.
 * Plugin fields win; otherwise the built-in map keeps date, date-time, and color unchanged.
 */
export function resolveFormatFormPresentation(
  format: string | undefined,
): FormatFormPresentation {
  ensureBuiltins();
  if (!format) return DEFAULT_FORMAT_FORM_PRESENTATION;
  const plugin = plugins.get(format);
  const fallback = FORMAT_FORM_PRESENTATION.get(format) ?? DEFAULT_FORMAT_FORM_PRESENTATION;
  return {
    inputType: plugin?.inputType ?? fallback.inputType,
    formControl: plugin?.formControl ?? fallback.formControl,
  };
}
