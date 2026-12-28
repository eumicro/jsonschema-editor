import {
  SchemaKeywordStrategyBase,
  type SchemaKeywordContext,
} from "./schema-keyword-strategy.js";
import { registerSchemaKeywordStrategy } from "./schema-keyword-registry.js";
import { writeOptionalString } from "./keyword-strategy-helpers.js";

export class DescriptionKeywordStrategy extends SchemaKeywordStrategyBase {
  readonly keyword = "description";
  readonly labelKey = "schemaAttributes.description";
  readonly group = "presentation" as const;
  readonly control = "description";
  readonly order = 20;

  appliesTo(_context: SchemaKeywordContext): boolean {
    return true;
  }

  read(context: SchemaKeywordContext): unknown {
    return context.node.description ?? "";
  }

  write(context: SchemaKeywordContext, value: unknown): void {
    context.node.description = writeOptionalString(value);
  }
}

registerSchemaKeywordStrategy(new DescriptionKeywordStrategy());
