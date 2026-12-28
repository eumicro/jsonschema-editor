import { RefSchema } from "../../model/index.js";
import { registerSchemaKeywordStrategy } from "./schema-keyword-registry.js";
import {
  SchemaKeywordStrategyBase,
  type SchemaKeywordContext,
} from "./schema-keyword-strategy.js";

export class RefKeywordStrategy extends SchemaKeywordStrategyBase {
  readonly keyword = "$ref";
  readonly labelKey = "schemaAttributes.ref";
  readonly group = "identity" as const;
  readonly control = "ref";
  readonly order = 20;

  appliesTo(context: SchemaKeywordContext): boolean {
    return context.node instanceof RefSchema;
  }

  read(context: SchemaKeywordContext): unknown {
    return context.node instanceof RefSchema ? context.node.ref : "";
  }

  write(_context: SchemaKeywordContext, _value: unknown): void {
    // Reference changes stay in the dialog because they replace the node.
  }
}

registerSchemaKeywordStrategy(new RefKeywordStrategy());
