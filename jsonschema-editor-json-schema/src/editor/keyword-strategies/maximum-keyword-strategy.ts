import {
  isNumericNode,
  readOptionalNumber,
  writeOptionalNumber,
} from "./keyword-strategy-helpers.js";
import { registerSchemaKeywordStrategy } from "./schema-keyword-registry.js";
import {
  SchemaKeywordStrategyBase,
  type SchemaKeywordContext,
} from "./schema-keyword-strategy.js";

export class MaximumKeywordStrategy extends SchemaKeywordStrategyBase {
  readonly keyword = "maximum";
  readonly labelKey = "schemaAttributes.maximum";
  readonly group = "validation" as const;
  readonly control = "number";
  readonly order = 20;

  appliesTo(context: SchemaKeywordContext): boolean {
    return isNumericNode(context.node);
  }

  read(context: SchemaKeywordContext): unknown {
    return isNumericNode(context.node) ? readOptionalNumber(context.node.maximum) : undefined;
  }

  write(context: SchemaKeywordContext, value: unknown): void {
    if (isNumericNode(context.node)) {
      context.node.maximum = writeOptionalNumber(value);
    }
  }
}

registerSchemaKeywordStrategy(new MaximumKeywordStrategy());
