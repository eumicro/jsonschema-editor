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

export class MinLengthKeywordStrategy extends SchemaKeywordStrategyBase {
  readonly keyword = "minLength";
  readonly labelKey = "schemaAttributes.minLength";
  readonly group = "validation" as const;
  readonly control = "number";
  readonly order = 10;

  appliesTo(context: SchemaKeywordContext): boolean {
    return isStringNode(context.node);
  }

  read(context: SchemaKeywordContext): unknown {
    return isStringNode(context.node) ? readOptionalNumber(context.node.minLength) : undefined;
  }

  write(context: SchemaKeywordContext, value: unknown): void {
    if (isStringNode(context.node)) {
      context.node.minLength = writeOptionalNumber(value);
    }
  }
}

registerSchemaKeywordStrategy(new MinLengthKeywordStrategy());
