import { ArraySchema } from "../../model/index.js";
import {
  readOptionalNumber,
  writeOptionalNumber,
} from "./keyword-strategy-helpers.js";
import { registerSchemaKeywordStrategy } from "./schema-keyword-registry.js";
import {
  SchemaKeywordStrategyBase,
  type SchemaKeywordContext,
} from "./schema-keyword-strategy.js";

export class MinItemsKeywordStrategy extends SchemaKeywordStrategyBase {
  readonly keyword = "minItems";
  readonly labelKey = "schemaAttributes.minItems";
  readonly group = "validation" as const;
  readonly control = "number";
  readonly order = 10;

  appliesTo(context: SchemaKeywordContext): boolean {
    return context.node instanceof ArraySchema;
  }

  read(context: SchemaKeywordContext): unknown {
    return context.node instanceof ArraySchema
      ? readOptionalNumber(context.node.minItems)
      : undefined;
  }

  write(context: SchemaKeywordContext, value: unknown): void {
    if (context.node instanceof ArraySchema) {
      context.node.minItems = writeOptionalNumber(value);
    }
  }
}

registerSchemaKeywordStrategy(new MinItemsKeywordStrategy());
