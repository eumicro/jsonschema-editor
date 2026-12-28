import { registerSchemaKeywordStrategy } from "./schema-keyword-registry.js";
import {
  SchemaKeywordStrategyBase,
  type SchemaKeywordContext,
} from "./schema-keyword-strategy.js";

export class EnumKeywordStrategy extends SchemaKeywordStrategyBase {
  readonly keyword = "enum";
  readonly labelKey = "schemaAttributes.enum";
  readonly group = "validation" as const;
  readonly control = "enum";
  readonly order = 100;

  appliesTo(_context: SchemaKeywordContext): boolean {
    return true;
  }

  read(context: SchemaKeywordContext): unknown {
    return context.node.enumValues;
  }

  write(context: SchemaKeywordContext, value: unknown): void {
    context.node.enumValues = Array.isArray(value) ? value : undefined;
  }
}

registerSchemaKeywordStrategy(new EnumKeywordStrategy());
