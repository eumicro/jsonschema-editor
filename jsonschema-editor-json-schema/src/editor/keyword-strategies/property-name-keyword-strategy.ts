import { isDefRootPath } from "../schema-document.js";
import {
  parentObjectFromContext,
  propertyNameFromContext,
} from "./keyword-strategy-helpers.js";
import { registerSchemaKeywordStrategy } from "./schema-keyword-registry.js";
import {
  SchemaKeywordStrategyBase,
  type SchemaKeywordContext,
} from "./schema-keyword-strategy.js";

export class PropertyNameKeywordStrategy extends SchemaKeywordStrategyBase {
  readonly keyword = "propertyName";
  readonly labelKey = "schemaAttributes.fieldName";
  readonly group = "identity" as const;
  readonly control = "propertyName";
  readonly order = 10;

  appliesTo(context: SchemaKeywordContext): boolean {
    if (!context.path) return false;
    if (isDefRootPath(context.path)) return true;
    return Boolean(parentObjectFromContext(context) && propertyNameFromContext(context));
  }

  read(context: SchemaKeywordContext): unknown {
    return propertyNameFromContext(context) ?? "";
  }

  write(_context: SchemaKeywordContext, _value: unknown): void {
    // Renaming stays in the dialog because it updates document paths.
  }
}

registerSchemaKeywordStrategy(new PropertyNameKeywordStrategy());
