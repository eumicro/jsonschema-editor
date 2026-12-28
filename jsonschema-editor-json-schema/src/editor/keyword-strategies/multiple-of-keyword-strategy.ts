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

export class MultipleOfKeywordStrategy extends SchemaKeywordStrategyBase {
  readonly keyword = "multipleOf";
  readonly labelKey = "schemaAttributes.multipleOf";
  readonly group = "validation" as const;
  readonly control = "number";
  readonly order = 50;

  appliesTo(context: SchemaKeywordContext): boolean {
    return isNumericNode(context.node);
  }

  read(context: SchemaKeywordContext): unknown {
    return isNumericNode(context.node) ? readOptionalNumber(context.node.multipleOf) : undefined;
  }

  write(context: SchemaKeywordContext, value: unknown): void {
    if (isNumericNode(context.node)) {
      context.node.multipleOf = writeOptionalNumber(value);
    }
  }
}

registerSchemaKeywordStrategy(new MultipleOfKeywordStrategy());
