import {
  isStringNode,
  readOptionalNumber,
  writeOptionalNumber,
} from "./keyword-strategy-helpers.js";
import { registerSchemaKeywordStrategy } from "./schema-keyword-registry.js";
import {
  SchemaKeywordStrategyBase,
  type SchemaKeywordContext,
} from "./schema-keyword-strategy.js";

export class MaxLengthKeywordStrategy extends SchemaKeywordStrategyBase {
  readonly keyword = "maxLength";
  readonly labelKey = "schemaAttributes.maxLength";
  readonly group = "validation" as const;
  readonly control = "number";
  readonly order = 20;

  appliesTo(context: SchemaKeywordContext): boolean {
    return isStringNode(context.node);
  }

  read(context: SchemaKeywordContext): unknown {
    return isStringNode(context.node) ? readOptionalNumber(context.node.maxLength) : undefined;
  }

  write(context: SchemaKeywordContext, value: unknown): void {
    if (isStringNode(context.node)) {
      context.node.maxLength = writeOptionalNumber(value);
    }
  }
}

registerSchemaKeywordStrategy(new MaxLengthKeywordStrategy());
