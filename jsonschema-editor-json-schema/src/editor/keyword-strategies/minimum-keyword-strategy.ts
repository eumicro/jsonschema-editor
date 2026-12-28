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

export class MinimumKeywordStrategy extends SchemaKeywordStrategyBase {
  readonly keyword = "minimum";
  readonly labelKey = "schemaAttributes.minimum";
  readonly group = "validation" as const;
  readonly control = "number";
  readonly order = 10;

  appliesTo(context: SchemaKeywordContext): boolean {
    return isNumericNode(context.node);
  }

  read(context: SchemaKeywordContext): unknown {
    return isNumericNode(context.node) ? readOptionalNumber(context.node.minimum) : undefined;
  }

  write(context: SchemaKeywordContext, value: unknown): void {
    if (isNumericNode(context.node)) {
      context.node.minimum = writeOptionalNumber(value);
    }
  }
}

registerSchemaKeywordStrategy(new MinimumKeywordStrategy());
