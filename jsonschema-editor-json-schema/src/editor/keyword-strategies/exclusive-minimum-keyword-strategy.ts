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

export class ExclusiveMinimumKeywordStrategy extends SchemaKeywordStrategyBase {
  readonly keyword = "exclusiveMinimum";
  readonly labelKey = "schemaAttributes.exclusiveMinimum";
  readonly group = "validation" as const;
  readonly control = "number";
  readonly order = 30;

  appliesTo(context: SchemaKeywordContext): boolean {
    return isNumericNode(context.node);
  }

  read(context: SchemaKeywordContext): unknown {
    return isNumericNode(context.node)
      ? readOptionalNumber(context.node.exclusiveMinimum)
      : undefined;
  }

  write(context: SchemaKeywordContext, value: unknown): void {
    if (isNumericNode(context.node)) {
      context.node.exclusiveMinimum = writeOptionalNumber(value);
    }
  }
}

registerSchemaKeywordStrategy(new ExclusiveMinimumKeywordStrategy());
