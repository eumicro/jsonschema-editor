import { RefSchema } from "../../model/index.js";
import { registerSchemaKeywordStrategy } from "./schema-keyword-registry.js";
import {
  SchemaKeywordStrategyBase,
  type SchemaKeywordContext,
} from "./schema-keyword-strategy.js";

export class TypeKeywordStrategy extends SchemaKeywordStrategyBase {
  readonly keyword = "type";
  readonly labelKey = "schemaAttributes.type";
  readonly group = "structure" as const;
  readonly control = "type";
  readonly order = 10;

  appliesTo(context: SchemaKeywordContext): boolean {
    return !(context.node instanceof RefSchema);
  }

  read(context: SchemaKeywordContext): unknown {
    return context.node.kind;
  }

  write(_context: SchemaKeywordContext, _value: unknown): void {
    // The first migration shows the type and does not switch it here.
  }
}

registerSchemaKeywordStrategy(new TypeKeywordStrategy());
