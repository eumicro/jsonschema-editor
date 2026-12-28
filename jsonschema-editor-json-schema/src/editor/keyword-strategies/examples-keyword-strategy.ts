import { registerSchemaKeywordStrategy } from "./schema-keyword-registry.js";
import {
  SchemaKeywordStrategyBase,
  type SchemaKeywordContext,
} from "./schema-keyword-strategy.js";

export class ExamplesKeywordStrategy extends SchemaKeywordStrategyBase {
  readonly keyword = "examples";
  readonly labelKey = "schemaAttributes.examples";
  readonly group = "validation" as const;
  readonly control = "json";
  readonly order = 130;

  appliesTo(_context: SchemaKeywordContext): boolean {
    return true;
  }

  read(context: SchemaKeywordContext): unknown {
    return context.node.examples;
  }

  write(context: SchemaKeywordContext, value: unknown): void {
    context.node.examples = Array.isArray(value) ? value : undefined;
  }
}

registerSchemaKeywordStrategy(new ExamplesKeywordStrategy());
