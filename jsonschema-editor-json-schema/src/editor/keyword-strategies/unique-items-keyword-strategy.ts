import { ArraySchema } from "../../model/index.js";
import { registerSchemaKeywordStrategy } from "./schema-keyword-registry.js";
import {
  SchemaKeywordStrategyBase,
  type SchemaKeywordContext,
} from "./schema-keyword-strategy.js";

export class UniqueItemsKeywordStrategy extends SchemaKeywordStrategyBase {
  readonly keyword = "uniqueItems";
  readonly labelKey = "schemaAttributes.uniqueItems";
  readonly group = "validation" as const;
  readonly control = "boolean";
  readonly order = 30;

  appliesTo(context: SchemaKeywordContext): boolean {
    return context.node instanceof ArraySchema;
  }

  read(context: SchemaKeywordContext): unknown {
    return context.node instanceof ArraySchema ? (context.node.uniqueItems ?? false) : undefined;
  }

  write(context: SchemaKeywordContext, value: unknown): void {
    if (context.node instanceof ArraySchema) {
      context.node.uniqueItems = value === true ? true : undefined;
    }
  }
}

registerSchemaKeywordStrategy(new UniqueItemsKeywordStrategy());
