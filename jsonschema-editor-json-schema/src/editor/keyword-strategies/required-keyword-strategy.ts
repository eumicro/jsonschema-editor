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

export class RequiredKeywordStrategy extends SchemaKeywordStrategyBase {
  readonly keyword = "required";
  readonly labelKey = "schemaAttributes.required";
  readonly group = "identity" as const;
  readonly control = "required";
  readonly order = 30;

  appliesTo(context: SchemaKeywordContext): boolean {
    if (!context.path || isDefRootPath(context.path)) return false;
    return Boolean(parentObjectFromContext(context) && propertyNameFromContext(context));
  }

  read(context: SchemaKeywordContext): unknown {
    const parent = parentObjectFromContext(context);
    const name = propertyNameFromContext(context);
    if (!parent || !name) return false;
    return parent.isPropertyRequired(name);
  }

  write(_context: SchemaKeywordContext, _value: unknown): void {
    // Required lives on the parent object and is written by the dialog.
  }
}

registerSchemaKeywordStrategy(new RequiredKeywordStrategy());
