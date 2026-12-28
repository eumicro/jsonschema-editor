import { ObjectSchema } from "../../model/index.js";
import {
  readOptionalNumber,
  writeOptionalNumber,
} from "./keyword-strategy-helpers.js";
import { registerSchemaKeywordStrategy } from "./schema-keyword-registry.js";
import {
  SchemaKeywordStrategyBase,
  type SchemaKeywordContext,
} from "./schema-keyword-strategy.js";

export class MinPropertiesKeywordStrategy extends SchemaKeywordStrategyBase {
  readonly keyword = "minProperties";
  readonly labelKey = "schemaAttributes.minProperties";
  readonly group = "validation" as const;
  readonly control = "number";
  readonly order = 10;

  appliesTo(context: SchemaKeywordContext): boolean {
    return context.node instanceof ObjectSchema;
  }

  read(context: SchemaKeywordContext): unknown {
    return context.node instanceof ObjectSchema
      ? readOptionalNumber(context.node.minProperties)
      : undefined;
  }

  write(context: SchemaKeywordContext, value: unknown): void {
    if (context.node instanceof ObjectSchema) {
      context.node.minProperties = writeOptionalNumber(value);
    }
  }
}

registerSchemaKeywordStrategy(new MinPropertiesKeywordStrategy());
