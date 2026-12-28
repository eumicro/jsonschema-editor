import {
  SchemaKeywordStrategyBase,
  type SchemaKeywordContext,
} from "./schema-keyword-strategy.js";
import { registerSchemaKeywordStrategy } from "./schema-keyword-registry.js";
import { writeOptionalString } from "./keyword-strategy-helpers.js";

export class TitleKeywordStrategy extends SchemaKeywordStrategyBase {
  readonly keyword = "title";
  readonly labelKey = "schemaAttributes.title";
  readonly group = "presentation" as const;
  readonly control = "string";
  readonly order = 10;

  appliesTo(_context: SchemaKeywordContext): boolean {
    return true;
  }

  read(context: SchemaKeywordContext): unknown {
    return context.node.title ?? "";
  }

  write(context: SchemaKeywordContext, value: unknown): void {
    context.node.title = writeOptionalString(value);
  }
}

registerSchemaKeywordStrategy(new TitleKeywordStrategy());
