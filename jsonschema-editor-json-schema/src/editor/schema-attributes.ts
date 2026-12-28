import { applyCustomAttributeWithComposition } from "../attribute-composition.js";
import { globalJsonSchemaAttributeRegistry } from "../attribute-registry.js";
import type { SchemaNode } from "../model/index.js";
import type { SchemaDocument } from "../document.js";
import { updateNodeAtPath } from "./schema-document.js";
import type { SchemaPath } from "./schema-editor.js";
import { loadBuiltInFormatPlugins } from "./format-registry.js";
import { loadBuiltInFormatPreviewStrategies } from "./format-preview-strategy.js";
import { loadBuiltInSchemaKeywordStrategies } from "./keyword-strategies/builtins.js";
import {
  globalSchemaKeywordStrategyRegistry,
  type SchemaKeywordStrategyRegistry,
} from "./keyword-strategies/schema-keyword-registry.js";
import type {
  ResolvedSchemaKeyword,
  SchemaKeywordContext,
} from "./keyword-strategies/schema-keyword-strategy.js";

loadBuiltInSchemaKeywordStrategies();
loadBuiltInFormatPlugins();
loadBuiltInFormatPreviewStrategies();

export interface SchemaAttributeField {
  name: string;
  labelKey: string;
  control?: string;
  group?: ResolvedSchemaKeyword["group"];
}

const DIALOG_ONLY_KEYWORDS = new Set(["propertyName", "required", "$ref", "itemsType"]);

export function resolveSchemaKeywordStrategies(
  context: SchemaKeywordContext,
  registry: SchemaKeywordStrategyRegistry = globalSchemaKeywordStrategyRegistry,
): ResolvedSchemaKeyword[] {
  loadBuiltInSchemaKeywordStrategies();
  return registry.resolve(context);
}

export function listSchemaAttributeFields(node: SchemaNode): SchemaAttributeField[] {
  return resolveSchemaKeywordStrategies({ node })
    .filter((entry) => !DIALOG_ONLY_KEYWORDS.has(entry.keyword))
    .map((entry) => ({
      name: entry.keyword,
      labelKey: entry.labelKey,
      control: entry.control,
      group: entry.group,
    }));
}

export function getSchemaAttributeValue(node: SchemaNode, name: string): unknown {
  const resolved = resolveSchemaKeywordStrategies({ node }).find((entry) => entry.keyword === name);
  if (resolved) return resolved.strategy.read({ node });

  const strategy = globalSchemaKeywordStrategyRegistry.find(name);
  if (strategy) return strategy.read({ node });

  return node.getCustomAttribute(name);
}

export function setSchemaAttributeValue(node: SchemaNode, name: string, value: unknown): void {
  const strategy = globalSchemaKeywordStrategyRegistry.find(name);
  if (strategy) {
    strategy.write({ node }, value);
    return;
  }

  const custom = resolveSchemaKeywordStrategies({ node }).find((entry) => entry.keyword === name);
  if (custom) {
    custom.strategy.write({ node }, value);
    return;
  }

  applyCustomAttributeWithComposition(
    node,
    globalJsonSchemaAttributeRegistry,
    name,
    value,
  );
}

export function patchSchemaAttribute(
  document: SchemaDocument,
  path: SchemaPath,
  name: string,
  value: unknown,
): SchemaDocument {
  return updateNodeAtPath(document, path, (node) => {
    setSchemaAttributeValue(node, name, value);
  });
}

export {
  globalSchemaKeywordStrategyRegistry,
  registerSchemaKeywordStrategy,
  SchemaKeywordStrategyRegistry,
} from "./keyword-strategies/schema-keyword-registry.js";
export type {
  ResolvedSchemaKeyword,
  SchemaKeywordContext,
  SchemaKeywordGroup,
  SchemaKeywordStrategy,
} from "./keyword-strategies/schema-keyword-strategy.js";
