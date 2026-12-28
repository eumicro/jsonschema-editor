import { ArraySchema } from "../../model/index.js";
import { registerSchemaKeywordStrategy } from "./schema-keyword-registry.js";
import {
  SchemaKeywordStrategyBase,
  type SchemaKeywordContext,
} from "./schema-keyword-strategy.js";

export class ItemsTypeKeywordStrategy extends SchemaKeywordStrategyBase {
  readonly keyword = "itemsType";
  readonly labelKey = "schemaAttributes.itemsType";
  readonly group = "structure" as const;
  readonly control = "itemsType";
  readonly order = 20;

  appliesTo(context: SchemaKeywordContext): boolean {
    if (context.node instanceof ArraySchema) return true;
    const path = context.path;
    return Boolean(path && path[path.length - 1] === "items");
  }

  read(context: SchemaKeywordContext): unknown {
    return context.node.kind;
  }

  write(_context: SchemaKeywordContext, _value: unknown): void {
    // Item type changes stay in the dialog because they replace nodes.
  }
}

registerSchemaKeywordStrategy(new ItemsTypeKeywordStrategy());
