import { registerSchemaKeywordStrategy } from "./schema-keyword-registry.js";
import {
  SchemaKeywordStrategyBase,
  type SchemaKeywordContext,
} from "./schema-keyword-strategy.js";

export class ConstKeywordStrategy extends SchemaKeywordStrategyBase {
  readonly keyword = "const";
  readonly labelKey = "schemaAttributes.const";
  readonly group = "validation" as const;
  readonly control = "json";
  readonly order = 120;

  appliesTo(_context: SchemaKeywordContext): boolean {
    return true;
  }

  read(context: SchemaKeywordContext): unknown {
    return context.node.constValue;
  }

  write(context: SchemaKeywordContext, value: unknown): void {
    context.node.constValue = value === "" ? undefined : value;
  }
}

registerSchemaKeywordStrategy(new ConstKeywordStrategy());
