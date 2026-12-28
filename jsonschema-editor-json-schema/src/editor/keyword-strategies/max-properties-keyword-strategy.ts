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

export class MaxPropertiesKeywordStrategy extends SchemaKeywordStrategyBase {
  readonly keyword = "maxProperties";
  readonly labelKey = "schemaAttributes.maxProperties";
  readonly group = "validation" as const;
  readonly control = "number";
  readonly order = 20;

  appliesTo(context: SchemaKeywordContext): boolean {
    return context.node instanceof ObjectSchema;
  }

  read(context: SchemaKeywordContext): unknown {
    return context.node instanceof ObjectSchema
      ? readOptionalNumber(context.node.maxProperties)
      : undefined;
  }

  write(context: SchemaKeywordContext, value: unknown): void {
    if (context.node instanceof ObjectSchema) {
      context.node.maxProperties = writeOptionalNumber(value);
    }
  }
}

registerSchemaKeywordStrategy(new MaxPropertiesKeywordStrategy());
