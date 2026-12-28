import {
  isStringNode,
  writeOptionalString,
} from "./keyword-strategy-helpers.js";
import { registerSchemaKeywordStrategy } from "./schema-keyword-registry.js";
import {
  SchemaKeywordStrategyBase,
  type SchemaKeywordContext,
} from "./schema-keyword-strategy.js";

export const JSON_SCHEMA_FORMAT_OPTIONS = [
  "date-time",
  "date",
  "time",
  "email",
  "hostname",
  "ipv4",
  "ipv6",
  "uri",
  "uri-reference",
  "uuid",
  "regex",
] as const;

export class FormatKeywordStrategy extends SchemaKeywordStrategyBase {
  readonly keyword = "format";
  readonly labelKey = "schemaAttributes.format";
  readonly group = "validation" as const;
  readonly control = "format";
  readonly order = 40;

  appliesTo(context: SchemaKeywordContext): boolean {
    return isStringNode(context.node);
  }

  read(context: SchemaKeywordContext): unknown {
    return isStringNode(context.node) ? (context.node.format ?? "") : "";
  }

  write(context: SchemaKeywordContext, value: unknown): void {
    if (isStringNode(context.node)) {
      context.node.format = writeOptionalString(value);
    }
  }
}

registerSchemaKeywordStrategy(new FormatKeywordStrategy());
