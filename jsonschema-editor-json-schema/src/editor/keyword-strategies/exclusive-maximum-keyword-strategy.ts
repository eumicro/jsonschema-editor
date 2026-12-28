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

export class ExclusiveMaximumKeywordStrategy extends SchemaKeywordStrategyBase {
  readonly keyword = "exclusiveMaximum";
  readonly labelKey = "schemaAttributes.exclusiveMaximum";
  readonly group = "validation" as const;
  readonly control = "number";
  readonly order = 40;

  appliesTo(context: SchemaKeywordContext): boolean {
    return isNumericNode(context.node);
  }

  read(context: SchemaKeywordContext): unknown {
    return isNumericNode(context.node)
      ? readOptionalNumber(context.node.exclusiveMaximum)
      : undefined;
  }

  write(context: SchemaKeywordContext, value: unknown): void {
    if (isNumericNode(context.node)) {
      context.node.exclusiveMaximum = writeOptionalNumber(value);
    }
  }
}

registerSchemaKeywordStrategy(new ExclusiveMaximumKeywordStrategy());
