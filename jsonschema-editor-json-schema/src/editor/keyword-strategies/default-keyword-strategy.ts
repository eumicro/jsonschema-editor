import { registerSchemaKeywordStrategy } from "./schema-keyword-registry.js";
import {
  SchemaKeywordStrategyBase,
  type SchemaKeywordContext,
} from "./schema-keyword-strategy.js";

export class DefaultKeywordStrategy extends SchemaKeywordStrategyBase {
  readonly keyword = "default";
  readonly labelKey = "schemaAttributes.default";
  readonly group = "validation" as const;
  readonly control = "json";
  readonly order = 110;

  appliesTo(_context: SchemaKeywordContext): boolean {
    return true;
  }

  read(context: SchemaKeywordContext): unknown {
    return context.node.defaultValue;
  }

  write(context: SchemaKeywordContext, value: unknown): void {
    context.node.defaultValue = value === "" ? undefined : value;
  }
}

registerSchemaKeywordStrategy(new DefaultKeywordStrategy());
